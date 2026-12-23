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

export function useLanSync(
  initialStateRef: React.MutableRefObject<PlanState>,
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
  const onRemoteRef = useRef(onRemoteState);
  onRemoteRef.current = onRemoteState;

  const sendStateNow = useCallback(async (stateToSend: PlanState) => {
    try {
      const res = await fetch('./api/sync/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: clientIdRef.current,
          state: extractSharedPlan(stateToSend),
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { revision?: number };
        if (typeof data.revision === 'number') {
          revisionRef.current = Math.max(revisionRef.current, data.revision);
        }
      }
    } catch {
      // Offline / dev server closed; localStorage still holds the full state
    }
  }, []);

  const pushUpdate = useCallback(
    (nextState: PlanState) => {
      if (!isAvailable) return;
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
      }
      pushTimerRef.current = window.setTimeout(() => {
        pushTimerRef.current = null;
        void sendStateNow(nextState);
      }, 220);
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
            onRemoteRef.current(payload.state);
          } else {
            // Seed brand-new LAN session from this device's current state
            await sendStateNow(initialStateRef.current);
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
          if (typeof data.revision === 'number') {
            revisionRef.current = Math.max(revisionRef.current, data.revision);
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
          if (typeof data.revision === 'number') {
            revisionRef.current = data.revision;
          }
          onRemoteRef.current(data.state);
        } catch {
          // ignore
        }
      });

      eventSource.onerror = () => {
        setConnected(false);
      };
    };

    void bootstrap();

    return () => {
      cancelled = true;
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
      eventSource?.close();
    };
  }, [isAvailable, initialStateRef, sendStateNow]);

  return {
    available: isAvailable,
    connected,
    clientsCount,
    urls,
    pushUpdate,
  };
}
