import {
  AwardKey,
  MonthIndex,
  PlanState,
  RuletaDeckKey,
} from '../types/plan';

export type SharedPlanData = Pick<
  PlanState,
  | 'updatedAt'
  | 'coupleNames'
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
    coupleNames: state.coupleNames,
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
    coupleNames: remote.coupleNames ?? local.coupleNames,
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

type IdTimestamped = { id: string; updatedAt?: number; isSample?: boolean };

/**
 * Append-safe LWW-Element-Set CRDT list merge.
 * - Items present in `tombstones` (explicitly deleted via trash/clear-samples) are excluded.
 * - Non-tombstoned items from BOTH sides are ALWAYS preserved (never accidentally wiped!).
 * - When both sides have the same `id`, the one with the higher `updatedAt` wins
 *   (breaking ties in favor of `preferIncoming` so newer edits win cleanly).
 */
function mergeListCRDT<T extends IdTimestamped>(
  baseArr: T[] | undefined,
  incomingArr: T[] | undefined,
  tombstones: Record<string, number>,
  preferIncomingOnTie: boolean
): T[] {
  const map = new Map<string, T>();

  for (const item of baseArr || []) {
    if (!item?.id) continue;
    const deletedAt = tombstones[item.id];
    if (deletedAt && deletedAt >= (item.updatedAt ?? 0)) continue;
    map.set(item.id, item);
  }

  for (const item of incomingArr || []) {
    if (!item?.id) continue;
    const deletedAt = tombstones[item.id];
    if (deletedAt && deletedAt >= (item.updatedAt ?? 0)) continue;

    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
    } else {
      const existingTs = existing.updatedAt ?? 0;
      const incomingTs = item.updatedAt ?? 0;
      if (
        incomingTs > existingTs ||
        (incomingTs === existingTs && preferIncomingOnTie)
      ) {
        map.set(item.id, item);
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Symmetric LWW-CRDT merge used on the client when combining local state with
 * an incoming server snapshot (after SSE event, reconnect, or wake-from-sleep).
 * Guarantees a stale server snapshot can NEVER erase local unsent goals/edits!
 */
export function mergeStatesCRDT(
  local: SharedPlanData,
  remote: SharedPlanData,
  tombstones: Record<string, number>
): SharedPlanData {
  // Awards LWW per slot
  const awardKeys: AwardKey[] = [
    'bestTrip',
    'bestFood',
    'funniestMoment',
    'biggestPride',
  ];
  const mergedAwards = { ...local.recap.awards };
  for (const k of awardKeys) {
    const loc = local.recap.awards[k];
    const rem = remote.recap?.awards?.[k];
    if (!rem) continue;
    const locTs = loc?.updatedAt ?? 0;
    const remTs = rem?.updatedAt ?? 0;
    if (remTs > locTs || (remTs === locTs && !loc?.title && rem.title)) {
      mergedAwards[k] = rem;
    } else if (remTs === locTs && loc?.isSample && !rem.isSample) {
      mergedAwards[k] = rem;
    }
  }

  // Reflections LWW per field
  const locRefl = local.recap.reflections;
  const remRefl = remote.recap?.reflections ?? locRefl;
  const pickField = (
    locVal: string,
    locTs: number | undefined,
    remVal: string,
    remTs: number | undefined
  ) => {
    const lt = locTs ?? 0;
    const rt = remTs ?? 0;
    if (rt > lt) return { val: remVal, ts: rt };
    if (lt > rt) return { val: locVal, ts: lt };
    // Equal timestamp: prefer remote if remote is non-empty and local was sample or empty
    if ((!locVal || locRefl.isSample) && remVal && !remRefl.isSample) {
      return { val: remVal, ts: rt };
    }
    if (remVal.length > locVal.length) return { val: remVal, ts: rt };
    return { val: locVal, ts: lt };
  };

  const g = pickField(
    locRefl.grateful,
    locRefl.gratefulUpdatedAt,
    remRefl.grateful,
    remRefl.gratefulUpdatedAt
  );
  const l = pickField(
    locRefl.learned,
    locRefl.learnedUpdatedAt,
    remRefl.learned,
    remRefl.learnedUpdatedAt
  );
  const lb = pickField(
    locRefl.leaveBehind,
    locRefl.leaveBehindUpdatedAt,
    remRefl.leaveBehind,
    remRefl.leaveBehindUpdatedAt
  );

  // Month anchors LWW per month
  const mergedAnchors = { ...local.monthAnchors };
  for (let i = 0; i < 12; i++) {
    const m = i as MonthIndex;
    const locA = local.monthAnchors[m];
    const remA = remote.monthAnchors?.[m];
    if (!remA) continue;
    const lt = locA?.updatedAt ?? 0;
    const rt = remA?.updatedAt ?? 0;
    if (rt > lt || (rt === lt && locA?.isSample && !remA.isSample)) {
      mergedAnchors[m] = remA;
    }
  }

  // Ruleta decks: prefer remote when local wasn't edited more recently
  const mergedDecks = { ...local.ruletaDecks };
  const deckKeys: RuletaDeckKey[] = [
    'pelicula',
    'bebida_piqueo',
    'plan_navidad',
    'pregunta',
  ];
  for (const dk of deckKeys) {
    const remD = remote.ruletaDecks?.[dk];
    const locD = local.ruletaDecks[dk];
    if (!remD) continue;
    if (JSON.stringify(remD.items) !== JSON.stringify(locD.items)) {
      // Keep remote unless local has strictly newer updatedAt
      if (new Date(remote.updatedAt).getTime() >= new Date(local.updatedAt).getTime()) {
        mergedDecks[dk] = remD;
      }
    }
  }

  // Trivia records: union locks & answers per question
  const mergedRecords = { ...(remote.triviaSession?.records || {}) };
  for (const [qId, locRec] of Object.entries(local.triviaSession.records || {})) {
    const remRec = mergedRecords[qId];
    if (!remRec) {
      mergedRecords[qId] = locRec;
    } else {
      mergedRecords[qId] = {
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

  const remoteIsNewer =
    new Date(remote.updatedAt).getTime() >= new Date(local.updatedAt).getTime();

  const isDefaultSamplePair = (names?: [string, string]) =>
    !names || (names[0] === 'Nico' && names[1] === 'Sofi');

  const mergedCoupleNames = !isDefaultSamplePair(remote.coupleNames)
    ? remote.coupleNames
    : !isDefaultSamplePair(local.coupleNames)
      ? local.coupleNames
      : remote.coupleNames ?? local.coupleNames;

  return {
    updatedAt: remoteIsNewer ? remote.updatedAt : local.updatedAt,
    coupleNames: mergedCoupleNames,
    recap: {
      awards: mergedAwards,
      moments: mergeListCRDT(
        local.recap.moments,
        remote.recap?.moments,
        tombstones,
        true
      ),
      reflections: {
        grateful: g.val,
        gratefulUpdatedAt: g.ts || undefined,
        learned: l.val,
        learnedUpdatedAt: l.ts || undefined,
        leaveBehind: lb.val,
        leaveBehindUpdatedAt: lb.ts || undefined,
        isSample: Boolean(locRefl.isSample && remRefl.isSample),
      },
    },
    goals: mergeListCRDT(local.goals, remote.goals, tombstones, true),
    trips: mergeListCRDT(local.trips, remote.trips, tombstones, true),
    monthAnchors: mergedAnchors,
    wishes: mergeListCRDT(local.wishes, remote.wishes, tombstones, true),
    ruletaDecks: mergedDecks,
    triviaQuestions: mergeListCRDT(
      local.triviaQuestions,
      remote.triviaQuestions,
      tombstones,
      true
    ),
    triviaSession: {
      ...(remoteIsNewer ? remote.triviaSession : local.triviaSession),
      records: mergedRecords,
    },
  };
}
