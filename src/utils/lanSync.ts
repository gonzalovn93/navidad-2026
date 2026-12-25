import { useCallback, useEffect, useRef, useState } from 'react';
import { PlanState } from '../types/plan';

export type SharedPlanData = Pick<
  PlanState,
  | 'updatedAt'
  | 'recap'
  | 'goals'
  | 'trips'
  | 'monthAnchors'
  | 'wishes'
  | 'ruletaDecks'
  | 'triviaQuestions'
  | 'triviaSession'
>;

export function extractSharedPlan(state: PlanState): SharedPlanData {
  return {
    updatedAt: state.updatedAt,
    recap: state.recap,
    goals: state.goals,
    trips: state.trips,
    monthAnchors: state.monthAnchors,
    wishes: state.wishes,
    ruletaDecks: state.ruletaDecks,
    triviaQuestions: state.triviaQuestions,
    triviaSession: state.triviaSession,
  };
}

export function mergeSharedPlan(
  local: PlanState,
  remote: Partial<SharedPlanData>
): PlanState {
  return {
    ...local,
    updatedAt: remote.updatedAt ?? local.updatedAt,
    recap: remote.recap ?? local.recap,
    goals: remote.goals ?? local.goals,
    trips: remote.trips ?? local.trips,
    monthAnchors: remote.monthAnchors ?? local.monthAnchors,
    wishes: remote.wishes ?? local.wishes,
    ruletaDecks: remote.ruletaDecks ?? local.ruletaDecks,
    triviaQuestions: remote.triviaQuestions ?? local.triviaQuestions,
    triviaSession: remote.triviaSession ?? local.triviaSession,
  };
}

export interface LanSyncStatus {
  available: boolean;
  connected: boolean;
  clientsCount: number;
  urls: string[];
  pushUpdate: (nextState: PlanState) => void;
}

function makeClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 10);
  }
  return `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function collectIds(state: SharedPlanData): Set<string> {
  const ids = new Set<string>();
  state.goals?.forEach((g) => ids.add(g.id));
  state.trips?.forEach((t) => ids.add(t.id));
  state.wishes?.forEach((w) => ids.add(w.id));
  state.recap?.moments?.forEach((m) => ids.add(m.id));
  state.triviaQuestions?.forEach((q) => ids.add(q.id));
  return ids;
}

export function useLanSync(
  stateRef: React.MutableRefObject<PlanState>,
  onRemoteState: (remote: SharedPlanData) => void
): LanSyncStatus {
  const isAvailable =
    typeof __LAN_SYNC_AVAILABLE__ !== 'undefined' && Boolean(__LAN_SYNC_AVAILABLE__);

  const [connected, setConnected] = useState(false);
  const [clientsCount, setClientsCount] = useState(0);
  const [urls, setUrls] = useState<string[]>([]);

  const clientIdRef = useRef<string>(makeClientId());
  const revisionRef = useRef<number>(0);
  const pushTimerRef = useRef<number | null>(null);
  const pendingStateRef = useRef<PlanState | null>(null);
  const lastSyncedIdsRef = useRef<Set<string>>(
    collectIds(extractSharedPlan(stateRef.current))
  );
  const deletedSinceSyncRef = useRef<Set<string>>(new Set());

  const onRemoteRef = useRef(onRemoteState);
  onRemoteRef.current = onRemoteState;

  const pullLatestState = useCallback(async () => {
    try {
      const stateRes = await fetch('./api/sync/state', { cache: 'no-store' });
      if (!stateRes.ok) return;
      const payload = (await stateRes.json()) as {
        revision?: number;
        state?: SharedPlanData | null;
      };
      if (
        payload.state &&
        typeof payload.revision === 'number' &&
        payload.revision > revisionRef.current
      ) {
        revisionRef.current = payload.revision;
        lastSyncedIdsRef.current = collectIds(payload.state);
        onRemoteRef.current(payload.state);
      }
    } catch {
      // ignore transient network drop
    }
  }, []);

  const sendStateNow = useCallback(
    async (stateToSend: PlanState, keepalive = false) => {
      const shared = extractSharedPlan(stateToSend);
      const nextIds = collectIds(shared);
      for (const oldId of lastSyncedIdsRef.current) {
        if (!nextIds.has(oldId)) {
          deletedSinceSyncRef.current.add(oldId);
        }
      }
      const deletedIds = Array.from(deletedSinceSyncRef.current);

      try {
        const res = await fetch('./api/sync/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          keepalive,
          body: JSON.stringify({
            clientId: clientIdRef.current,
            baseRevision: revisionRef.current,
            deletedIds,
            state: shared,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            revision?: number;
            merged?: boolean;
            state?: SharedPlanData;
          };
          if (typeof data.revision === 'number') {
            revisionRef.current = Math.max(revisionRef.current, data.revision);
          }
          deletedSinceSyncRef.current.clear();
          if (data.merged && data.state && !pendingStateRef.current) {
            lastSyncedIdsRef.current = collectIds(data.state);
            onRemoteRef.current(data.state);
          } else {
            lastSyncedIdsRef.current = nextIds;
          }
        }
      } catch {
        // Offline / server closed; localStorage still holds the full state
      }
    },
    []
  );

  const pushUpdate = useCallback(
    (nextState: PlanState) => {
      if (!isAvailable) return;
      pendingStateRef.current = nextState;
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
      }
      pushTimerRef.current = window.setTimeout(() => {
        pushTimerRef.current = null;
        const latest = pendingStateRef.current;
        pendingStateRef.current = null;
        if (latest) {
          void sendStateNow(latest);
        }
      }, 120);
    },
    [isAvailable, sendStateNow]
  );

  useEffect(() => {
    if (!isAvailable) return;

    let cancelled = false;
    let eventSource: EventSource | null = null;

    const bootstrap = async () => {
      try {
        const [infoRes, stateRes] = await Promise.all([
          fetch('./api/sync/info', { cache: 'no-store' }),
          fetch('./api/sync/state', { cache: 'no-store' }),
        ]);

        if (cancelled) return;

        if (infoRes.ok) {
          const info = (await infoRes.json()) as {
            urls?: string[];
            clients?: number;
          };
          if (Array.isArray(info.urls)) setUrls(info.urls);
          if (typeof info.clients === 'number') setClientsCount(info.clients);
        }

        if (stateRes.ok) {
          const payload = (await stateRes.json()) as {
            revision?: number;
            state?: SharedPlanData | null;
          };
          if (payload.state && (payload.revision ?? 0) > 0) {
            revisionRef.current = payload.revision ?? 1;
            lastSyncedIdsRef.current = collectIds(payload.state);
            onRemoteRef.current(payload.state);
          } else {
            await sendStateNow(stateRef.current);
          }
        }
      } catch {
        return;
      }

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
          // Re-sync automatically if mobile tab reconnected behind server revision!
          if (
            typeof data.revision === 'number' &&
            data.revision > revisionRef.current
          ) {
            void pullLatestState();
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
            state?: SharedPlanData;
          };
          if (!data.state) return;
          if (data.senderId === clientIdRef.current) return;
          if (
            typeof data.revision === 'number' &&
            data.revision <= revisionRef.current
          ) {
            return;
          }
          // If this device has an unsent keystroke queued, flush it so server merges both!
          if (pendingStateRef.current) {
            const toFlush = pendingStateRef.current;
            pendingStateRef.current = null;
            if (pushTimerRef.current !== null) {
              window.clearTimeout(pushTimerRef.current);
              pushTimerRef.current = null;
            }
            void sendStateNow(toFlush);
            return;
          }
          if (typeof data.revision === 'number') {
            revisionRef.current = data.revision;
          }
          lastSyncedIdsRef.current = collectIds(data.state);
          onRemoteRef.current(data.state);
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
        void pullLatestState();
      }
    };

    const handlePageHide = () => {
      if (pendingStateRef.current) {
        const latest = pendingStateRef.current;
        pendingStateRef.current = null;
        if (pushTimerRef.current !== null) {
          window.clearTimeout(pushTimerRef.current);
          pushTimerRef.current = null;
        }
        void sendStateNow(latest, true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    void bootstrap();

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
      eventSource?.close();
    };
  }, [isAvailable, stateRef, sendStateNow, pullLatestState]);

  return {
    available: isAvailable,
    connected,
    clientsCount,
    urls,
    pushUpdate,
  };
}
