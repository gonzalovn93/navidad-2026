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

interface SyncDiff {
  deletedIds: string[];
  modifiedItemIds: string[];
  modifiedAwards: string[];
  modifiedReflections: string[];
  modifiedAnchorMonths: string[];
  modifiedDecks: string[];
  modifiedTriviaSession: boolean;
}

function makeClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 10);
  }
  return `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function indexById<T extends { id: string }>(arr?: T[]): Map<string, T> {
  const map = new Map<string, T>();
  if (Array.isArray(arr)) {
    for (const item of arr) {
      if (item?.id) map.set(item.id, item);
    }
  }
  return map;
}

function computeDiff(
  base: SharedPlanData | null,
  next: SharedPlanData
): SyncDiff {
  const deletedIds = new Set<string>();
  const modifiedItemIds = new Set<string>();
  const modifiedAwards = new Set<string>();
  const modifiedReflections = new Set<string>();
  const modifiedAnchorMonths = new Set<string>();
  const modifiedDecks = new Set<string>();

  if (!base) {
    return {
      deletedIds: [],
      modifiedItemIds: [],
      modifiedAwards: [],
      modifiedReflections: [],
      modifiedAnchorMonths: [],
      modifiedDecks: [],
      modifiedTriviaSession: false,
    };
  }

  const diffLists = <T extends { id: string }>(prevArr?: T[], nextArr?: T[]) => {
    const prevMap = indexById(prevArr);
    const nextMap = indexById(nextArr);
    for (const [id] of prevMap) {
      if (!nextMap.has(id)) deletedIds.add(id);
    }
    for (const [id, item] of nextMap) {
      const prevItem = prevMap.get(id);
      if (!prevItem || JSON.stringify(prevItem) !== JSON.stringify(item)) {
        modifiedItemIds.add(id);
      }
    }
  };

  diffLists(base.goals, next.goals);
  diffLists(base.trips, next.trips);
  diffLists(base.wishes, next.wishes);
  diffLists(base.recap?.moments, next.recap?.moments);
  diffLists(base.triviaQuestions, next.triviaQuestions);

  for (const key of Object.keys(next.recap?.awards || {})) {
    const aPrev = (base.recap?.awards as Record<string, unknown>)?.[key];
    const aNext = (next.recap?.awards as Record<string, unknown>)?.[key];
    if (JSON.stringify(aPrev) !== JSON.stringify(aNext)) {
      modifiedAwards.add(key);
    }
  }

  for (const field of ['grateful', 'learned', 'leaveBehind', 'isSample'] as const) {
    if (base.recap?.reflections?.[field] !== next.recap?.reflections?.[field]) {
      modifiedReflections.add(field);
    }
  }

  for (const m of Object.keys(next.monthAnchors || {})) {
    const prevA = (base.monthAnchors as Record<string, unknown>)?.[m];
    const nextA = (next.monthAnchors as Record<string, unknown>)?.[m];
    if (JSON.stringify(prevA) !== JSON.stringify(nextA)) {
      modifiedAnchorMonths.add(m);
    }
  }

  for (const dk of Object.keys(next.ruletaDecks || {})) {
    const prevD = (base.ruletaDecks as Record<string, unknown>)?.[dk];
    const nextD = (next.ruletaDecks as Record<string, unknown>)?.[dk];
    if (JSON.stringify(prevD) !== JSON.stringify(nextD)) {
      modifiedDecks.add(dk);
    }
  }

  const modifiedTriviaSession =
    JSON.stringify(base.triviaSession) !== JSON.stringify(next.triviaSession);

  return {
    deletedIds: Array.from(deletedIds),
    modifiedItemIds: Array.from(modifiedItemIds),
    modifiedAwards: Array.from(modifiedAwards),
    modifiedReflections: Array.from(modifiedReflections),
    modifiedAnchorMonths: Array.from(modifiedAnchorMonths),
    modifiedDecks: Array.from(modifiedDecks),
    modifiedTriviaSession,
  };
}

function mergeListWithLocalDiff<T extends { id: string }>(
  remoteArr: T[],
  localArr: T[],
  modifiedSet: Set<string>,
  deletedSet: Set<string>
): T[] {
  const map = new Map<string, T>();
  for (const item of remoteArr || []) {
    if (item?.id && !deletedSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  for (const item of localArr || []) {
    if (!item?.id) continue;
    if (!map.has(item.id) || modifiedSet.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

/**
 * 3-way client merge: rebases unsent local keystrokes on top of an incoming
 * remote revision so neither partner's active typing nor remote additions are
 * ever overwritten.
 */
function rebaseLocalOnRemote(
  remote: SharedPlanData,
  local: SharedPlanData,
  localDiff: SyncDiff
): SharedPlanData {
  const deletedSet = new Set(localDiff.deletedIds);
  const modItems = new Set(localDiff.modifiedItemIds);
  const modAwards = new Set(localDiff.modifiedAwards);
  const modRefl = new Set(localDiff.modifiedReflections);
  const modAnchors = new Set(localDiff.modifiedAnchorMonths);
  const modDecks = new Set(localDiff.modifiedDecks);

  const awards = { ...remote.recap.awards };
  for (const k of Object.keys(local.recap.awards) as Array<keyof typeof awards>) {
    if (modAwards.has(k)) {
      awards[k] = local.recap.awards[k];
    }
  }

  const reflections = { ...remote.recap.reflections };
  if (modRefl.has('grateful')) reflections.grateful = local.recap.reflections.grateful;
  if (modRefl.has('learned')) reflections.learned = local.recap.reflections.learned;
  if (modRefl.has('leaveBehind')) reflections.leaveBehind = local.recap.reflections.leaveBehind;
  if (modRefl.has('isSample')) reflections.isSample = local.recap.reflections.isSample;

  const monthAnchors = { ...remote.monthAnchors };
  for (const m of Object.keys(local.monthAnchors)) {
    if (modAnchors.has(m)) {
      const idx = Number(m) as keyof typeof monthAnchors;
      monthAnchors[idx] = local.monthAnchors[idx];
    }
  }

  const ruletaDecks = { ...remote.ruletaDecks };
  for (const dk of Object.keys(local.ruletaDecks) as Array<keyof typeof ruletaDecks>) {
    if (modDecks.has(dk)) {
      ruletaDecks[dk] = local.ruletaDecks[dk];
    }
  }

  const mergedTriviaRecords = { ...remote.triviaSession.records };
  if (localDiff.modifiedTriviaSession) {
    for (const [qId, locRec] of Object.entries(local.triviaSession.records)) {
      const remRec = mergedTriviaRecords[qId];
      if (!remRec) {
        mergedTriviaRecords[qId] = locRec;
      } else {
        mergedTriviaRecords[qId] = {
          ...remRec,
          ...locRec,
          gonzaAnswer: locRec.gonzaAnswer || remRec.gonzaAnswer,
          anitaAnswer: locRec.anitaAnswer || remRec.anitaAnswer,
          gonzaLocked: Boolean(locRec.gonzaLocked || remRec.gonzaLocked),
          anitaLocked: Boolean(locRec.anitaLocked || remRec.anitaLocked),
          revealed: Boolean(locRec.revealed || remRec.revealed),
          outcome: locRec.outcome ?? remRec.outcome,
        };
      }
    }
  }

  return {
    updatedAt: local.updatedAt,
    recap: {
      awards,
      moments: mergeListWithLocalDiff(
        remote.recap.moments,
        local.recap.moments,
        modItems,
        deletedSet
      ),
      reflections,
    },
    goals: mergeListWithLocalDiff(remote.goals, local.goals, modItems, deletedSet),
    trips: mergeListWithLocalDiff(remote.trips, local.trips, modItems, deletedSet),
    monthAnchors,
    wishes: mergeListWithLocalDiff(remote.wishes, local.wishes, modItems, deletedSet),
    ruletaDecks,
    triviaQuestions: mergeListWithLocalDiff(
      remote.triviaQuestions,
      local.triviaQuestions,
      modItems,
      deletedSet
    ),
    triviaSession: localDiff.modifiedTriviaSession
      ? {
          ...remote.triviaSession,
          ...local.triviaSession,
          records: mergedTriviaRecords,
        }
      : remote.triviaSession,
  };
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
  const lastSyncedStateRef = useRef<SharedPlanData | null>(
    extractSharedPlan(stateRef.current)
  );

  const onRemoteRef = useRef(onRemoteState);
  onRemoteRef.current = onRemoteState;

  const applyRemoteSafely = useCallback(
    (remoteState: SharedPlanData, remoteRevision: number) => {
      if (pendingStateRef.current) {
        const localShared = extractSharedPlan(pendingStateRef.current);
        const localDiff = computeDiff(lastSyncedStateRef.current, localShared);
        const rebased = rebaseLocalOnRemote(remoteState, localShared, localDiff);
        revisionRef.current = Math.max(revisionRef.current, remoteRevision);
        lastSyncedStateRef.current = remoteState;
        pendingStateRef.current = mergeSharedPlan(
          pendingStateRef.current,
          rebased
        );
        onRemoteRef.current(rebased);
      } else {
        revisionRef.current = Math.max(revisionRef.current, remoteRevision);
        lastSyncedStateRef.current = remoteState;
        onRemoteRef.current(remoteState);
      }
    },
    []
  );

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
        applyRemoteSafely(payload.state, payload.revision);
      }
    } catch {
      // ignore transient network drop
    }
  }, [applyRemoteSafely]);

  const sendStateNow = useCallback(
    async (stateToSend: PlanState, keepalive = false) => {
      const shared = extractSharedPlan(stateToSend);
      const diff = computeDiff(lastSyncedStateRef.current, shared);

      try {
        const res = await fetch('./api/sync/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          keepalive,
          body: JSON.stringify({
            clientId: clientIdRef.current,
            baseRevision: revisionRef.current,
            diff,
            state: shared,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            revision?: number;
            merged?: boolean;
            state?: SharedPlanData;
          };
          const rev =
            typeof data.revision === 'number'
              ? data.revision
              : revisionRef.current;
          if (data.merged && data.state) {
            applyRemoteSafely(data.state, rev);
          } else {
            revisionRef.current = Math.max(revisionRef.current, rev);
            lastSyncedStateRef.current = shared;
          }
        }
      } catch {
        // Offline / server closed; localStorage still holds the full state
      }
    },
    [applyRemoteSafely]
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
            lastSyncedStateRef.current = payload.state;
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
          applyRemoteSafely(
            data.state,
            typeof data.revision === 'number' ? data.revision : revisionRef.current
          );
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
  }, [isAvailable, stateRef, sendStateNow, pullLatestState, applyRemoteSafely]);

  return {
    available: isAvailable,
    connected,
    clientsCount,
    urls,
    pushUpdate,
  };
}
