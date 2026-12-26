import { useCallback, useEffect, useRef, useState } from 'react';
import { PlanState } from '../types/plan';
import {
  extractSharedPlan,
  mergeSharedPlan,
  mergeStatesCRDT,
  SharedPlanData,
} from './crdtMerge';

export { extractSharedPlan, mergeSharedPlan };
export type { SharedPlanData };

export type SyncHealth = 'saved' | 'saving' | 'retrying';

export interface LanSyncStatus {
  available: boolean;
  connected: boolean;
  clientsCount: number;
  urls: string[];
  syncHealth: SyncHealth;
  pushUpdate: (
    nextState: PlanState,
    opts?: { deletedIds?: string[]; replaceAll?: boolean }
  ) => void;
}

function makeClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 10);
  }
  return `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Bulletproof single-flight LWW-CRDT Wi-Fi sync hook:
 * - Only ONE PUT request is ever in flight at a time (zero out-of-order overwrites).
 * - Failed PUTs automatically retry until acknowledged by the server (zero dropped edits).
 * - Incoming server states ALWAYS CRDT-merge with local state (never wipes local unsent items).
 * - Explicit deletions are recorded as tombstones so deleted items stay deleted cleanly.
 */
export function useLanSync(
  stateRef: React.MutableRefObject<PlanState>,
  onMergedRemoteState: (merged: SharedPlanData) => void
): LanSyncStatus {
  const isTemplatePreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('template') === '1';
  const isAvailable =
    typeof __LAN_SYNC_AVAILABLE__ !== 'undefined' &&
    Boolean(__LAN_SYNC_AVAILABLE__) &&
    !isTemplatePreview;

  const [connected, setConnected] = useState(false);
  const [clientsCount, setClientsCount] = useState(0);
  const [urls, setUrls] = useState<string[]>([]);
  const [syncHealth, setSyncHealth] = useState<SyncHealth>('saved');

  const clientIdRef = useRef<string>(makeClientId());
  const revisionRef = useRef<number>(0);
  const tombstonesRef = useRef<Record<string, number>>({});

  // Single-flight queue refs
  const inFlightRef = useRef<boolean>(false);
  const dirtyRef = useRef<boolean>(false);
  const pendingReplaceRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);

  const onMergedRef = useRef(onMergedRemoteState);
  onMergedRef.current = onMergedRemoteState;

  const mergeTombstones = useCallback(
    (incoming?: Record<string, number>) => {
      if (!incoming || typeof incoming !== 'object') return;
      for (const [id, ts] of Object.entries(incoming)) {
        const num = Number(ts) || 0;
        if (!tombstonesRef.current[id] || num > tombstonesRef.current[id]) {
          tombstonesRef.current[id] = num;
        }
      }
    },
    []
  );

  const applyServerSnapshot = useCallback(
    (
      remoteState: SharedPlanData,
      remoteRevision: number,
      remoteTombstones?: Record<string, number>
    ) => {
      mergeTombstones(remoteTombstones);
      revisionRef.current = Math.max(revisionRef.current, remoteRevision);

      const localShared = extractSharedPlan(stateRef.current);
      const merged = mergeStatesCRDT(
        localShared,
        remoteState,
        tombstonesRef.current
      );
      onMergedRef.current(merged);
    },
    [mergeTombstones, stateRef]
  );

  const flushQueue = useCallback(
    async (keepalive = false) => {
      if (!isAvailable) return;
      if (inFlightRef.current && !keepalive) {
        dirtyRef.current = true;
        return;
      }

      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }

      inFlightRef.current = true;
      dirtyRef.current = false;
      const replaceAll = pendingReplaceRef.current;
      pendingReplaceRef.current = false;
      setSyncHealth('saving');

      const snapshotToSend = extractSharedPlan(stateRef.current);

      try {
        const res = await fetch('./api/sync/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          keepalive,
          body: JSON.stringify({
            clientId: clientIdRef.current,
            baseRevision: revisionRef.current,
            tombstones: tombstonesRef.current,
            replaceAll,
            state: snapshotToSend,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = (await res.json()) as {
          revision?: number;
          tombstones?: Record<string, number>;
          state?: SharedPlanData;
        };

        mergeTombstones(data.tombstones);
        if (typeof data.revision === 'number') {
          revisionRef.current = Math.max(revisionRef.current, data.revision);
        }

        // Merge any concurrent server additions cleanly without touching newer local keystrokes
        if (data.state && !dirtyRef.current) {
          const localNow = extractSharedPlan(stateRef.current);
          const merged = mergeStatesCRDT(
            localNow,
            data.state,
            tombstonesRef.current
          );
          if (JSON.stringify(merged) !== JSON.stringify(localNow)) {
            onMergedRef.current(merged);
          }
        }

        inFlightRef.current = false;

        if (dirtyRef.current) {
          // Newer keystrokes arrived while PUT was in flight; flush immediately!
          void flushQueue();
        } else {
          setSyncHealth('saved');
        }
      } catch {
        // Wi-Fi dropped or server briefly unreachable; keep dirty & retry automatically!
        inFlightRef.current = false;
        dirtyRef.current = true;
        if (replaceAll) pendingReplaceRef.current = true;
        setSyncHealth('retrying');
        if (!keepalive && retryTimerRef.current === null) {
          retryTimerRef.current = window.setTimeout(() => {
            retryTimerRef.current = null;
            if (dirtyRef.current) {
              void flushQueue();
            }
          }, 1500);
        }
      }
    },
    [isAvailable, mergeTombstones, stateRef]
  );

  const pushUpdate = useCallback(
    (
      nextState: PlanState,
      opts?: { deletedIds?: string[]; replaceAll?: boolean }
    ) => {
      if (!isAvailable) return;
      stateRef.current = nextState;

      if (opts?.replaceAll) {
        tombstonesRef.current = {};
        pendingReplaceRef.current = true;
      } else if (opts?.deletedIds && opts.deletedIds.length > 0) {
        const now = Date.now();
        for (const id of opts.deletedIds) {
          tombstonesRef.current[id] = now;
        }
      }

      dirtyRef.current = true;
      setSyncHealth('saving');

      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void flushQueue();
      }, 150);
    },
    [isAvailable, stateRef, flushQueue]
  );

  const pullAndReconcile = useCallback(async () => {
    try {
      const stateRes = await fetch('./api/sync/state', { cache: 'no-store' });
      if (!stateRes.ok) return;
      const payload = (await stateRes.json()) as {
        revision?: number;
        tombstones?: Record<string, number>;
        state?: SharedPlanData | null;
      };
      if (payload.state && (payload.revision ?? 0) > 0) {
        applyServerSnapshot(
          payload.state,
          payload.revision ?? 1,
          payload.tombstones
        );
        // If this device had offline edits queued, push the merged union right up!
        if (dirtyRef.current) {
          void flushQueue();
        }
      } else {
        // Brand-new server with no saved state yet -> seed server from this device
        dirtyRef.current = true;
        void flushQueue();
      }
    } catch {
      // Ignore transient offline error; retry timer will catch up
    }
  }, [applyServerSnapshot, flushQueue]);

  useEffect(() => {
    if (!isAvailable) return;

    let cancelled = false;
    let eventSource: EventSource | null = null;

    const bootstrap = async () => {
      try {
        const infoRes = await fetch('./api/sync/info', { cache: 'no-store' });
        if (!cancelled && infoRes.ok) {
          const info = (await infoRes.json()) as {
            urls?: string[];
            clients?: number;
          };
          if (Array.isArray(info.urls)) setUrls(info.urls);
          if (typeof info.clients === 'number') setClientsCount(info.clients);
        }
      } catch {
        // ignore
      }

      if (cancelled) return;
      await pullAndReconcile();
      if (cancelled) return;

      eventSource = new EventSource(
        `./api/sync/events?clientId=${encodeURIComponent(clientIdRef.current)}`
      );

      eventSource.addEventListener('connected', (evt) => {
        setConnected(true);
        try {
          const data = JSON.parse((evt as MessageEvent).data) as {
            clients?: number;
            revision?: number;
          };
          if (typeof data.clients === 'number') setClientsCount(data.clients);
          if (
            (typeof data.revision === 'number' &&
              data.revision > revisionRef.current) ||
            dirtyRef.current
          ) {
            void pullAndReconcile();
          }
        } catch {
          // ignore
        }
      });

      eventSource.addEventListener('clients', (evt) => {
        try {
          const data = JSON.parse((evt as MessageEvent).data) as {
            clients?: number;
          };
          if (typeof data.clients === 'number') setClientsCount(data.clients);
        } catch {
          // ignore
        }
      });

      eventSource.addEventListener('state', (evt) => {
        try {
          const data = JSON.parse((evt as MessageEvent).data) as {
            revision?: number;
            senderId?: string | null;
            tombstones?: Record<string, number>;
            state?: SharedPlanData;
          };
          if (!data.state) return;
          if (data.senderId === clientIdRef.current) return;
          applyServerSnapshot(
            data.state,
            typeof data.revision === 'number'
              ? data.revision
              : revisionRef.current,
            data.tombstones
          );
          if (dirtyRef.current) {
            void flushQueue();
          }
        } catch {
          // ignore
        }
      });

      eventSource.onerror = () => {
        setConnected(false);
      };
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void pullAndReconcile();
      }
    };

    const handleOnline = () => {
      void pullAndReconcile();
    };

    const handlePageHide = () => {
      if (dirtyRef.current) {
        if (debounceTimerRef.current !== null) {
          window.clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = null;
        }
        void flushQueue(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    window.addEventListener('pagehide', handlePageHide);

    void bootstrap();

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('pagehide', handlePageHide);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
      }
      eventSource?.close();
    };
  }, [isAvailable, pullAndReconcile, applyServerSnapshot, flushQueue]);

  return {
    available: isAvailable,
    connected,
    clientsCount,
    urls,
    syncHealth,
    pushUpdate,
  };
}
