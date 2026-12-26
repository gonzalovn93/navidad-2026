import {
  ALL_MONTHS,
  AWARD_META,
  createDefaultMonthAnchors,
  createDefaultPlanState,
  DEFAULT_COUPLE_NAMES,
  DEFAULT_RULETA_DECKS,
  displayPerson,
  formatCoupleLabel,
  formatMonthsList,
  GOAL_CATEGORIES,
  GOAL_PRIORITY_META,
  hasCustomCoupleNames,
  MONTHS_FULL,
  MONTHS_SHORT,
  TRIP_STATUS_META,
} from '../data/defaultData';
import { AwardKey, MonthIndex, PlanState } from '../types/plan';

function escapeTableCell(value: string): string {
  return (value || '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function generatePlanMarkdown(state: PlanState): string {
  const lines: string[] = [];
  const coupleTitle = hasCustomCoupleNames(state.coupleNames)
    ? formatCoupleLabel(state.coupleNames)
    : 'Nuestro Plan';
  const p1 = displayPerson('Gonza', state.coupleNames);
  const p2 = displayPerson('Anita', state.coupleNames);

  lines.push('---');
  lines.push(`title: "Recap 2026 · Plan 2027 (${coupleTitle})"`);
  lines.push('date: 2026-12-25');
  lines.push(`authors: [${p1}, ${p2}]`);
  lines.push('year: 2027');
  lines.push('---');
  lines.push('');
  lines.push(`# Recap 2026 · Plan 2027 (${coupleTitle})`);
  lines.push('');

  // 1. Recap 2026
  lines.push('## ✨ Recap 2026');
  lines.push('');
  lines.push('### 🏆 Top 4 del 2026');
  (Object.keys(AWARD_META) as AwardKey[]).forEach((key) => {
    const meta = AWARD_META[key];
    const award = state.recap.awards[key];
    const title = award.title.trim() || '_Por completar_';
    const detail = award.detail.trim() ? `. ${award.detail.trim()}` : '';
    lines.push(`- **${meta.emoji} ${meta.label}:** ${title}${detail}`);
  });
  lines.push('');

  lines.push('### 🗓️ Línea de tiempo 2026');
  const sortedMoments = [...state.recap.moments].sort((a, b) => a.month - b.month);
  if (sortedMoments.length === 0) {
    lines.push('- _Sin momentos registrados._');
  } else {
    sortedMoments.forEach((moment) => {
      const note = moment.note.trim() ? `: ${moment.note.trim()}` : '';
      const who = displayPerson(moment.suggestedBy, state.coupleNames);
      lines.push(
        `- **${MONTHS_SHORT[moment.month]} 2026 · ${moment.title.trim()}** _(${who})_${note}`
      );
    });
  }
  lines.push('');

  lines.push('### 🕯️ Reflexión de Cierre de Año');
  lines.push('');
  lines.push('**Lo que más agradecemos del 2026**');
  lines.push(state.recap.reflections.grateful.trim() || '_Por completar_');
  lines.push('');
  lines.push('**Lo que aprendimos juntos**');
  lines.push(state.recap.reflections.learned.trim() || '_Por completar_');
  lines.push('');
  lines.push('**Lo que dejamos atrás en el 2026**');
  lines.push(state.recap.reflections.leaveBehind.trim() || '_Por completar_');
  lines.push('');

  // 2. Metas 2027
  lines.push('## 🎯 Metas 2027');
  lines.push('');
  const completedCount = state.goals.filter((g) => g.completed).length;
  lines.push(
    `> Progreso: **${completedCount} de ${state.goals.length}** metas completadas.`
  );
  lines.push('');

  GOAL_CATEGORIES.forEach((cat) => {
    lines.push(`### ${cat.emoji} ${cat.label}`);
    const catGoals = state.goals
      .filter((g) => g.category === cat.key)
      .sort((a, b) => a.order - b.order);

    if (catGoals.length === 0) {
      lines.push('- _Sin metas en esta categoría._');
    } else {
      catGoals.forEach((goal) => {
        const check = goal.completed ? 'x' : ' ';
        const prio = GOAL_PRIORITY_META[goal.priority].label;
        const who = displayPerson(goal.owner, state.coupleNames);
        lines.push(
          `- [${check}] **${goal.title.trim()}** · \`${who}\` · ${prio} · \`${goal.quarter}\``
        );
        if (goal.firstStep.trim()) {
          lines.push(`  - _Primer paso:_ ${goal.firstStep.trim()}`);
        }
      });
    }
    lines.push('');
  });

  // 3. Viajes 2027
  lines.push('## ✈️ Viajes 2027');
  lines.push('');
  const activeTrips = state.trips.filter(
    (t) => t.status === 'confirmado' || t.status === 'evaluacion'
  );
  const totalDays = activeTrips.reduce((sum, t) => sum + (Number(t.days) || 0), 0);
  const totalBudget = activeTrips.reduce(
    (sum, t) => sum + (Number(t.budgetUsd) || 0),
    0
  );

  lines.push(
    `> Activos (Confirmados + En evaluación): **${totalDays} días** · **$${totalBudget.toLocaleString('en-US')} USD** aprox.`
  );

  const specialAnchors = ALL_MONTHS.map((m) => state.monthAnchors[m]).filter(
    (a) => a && a.isSpecial
  );
  if (specialAnchors.length > 0) {
    const anchorSummary = specialAnchors
      .map((a) => `${MONTHS_FULL[a.month]}${a.label.trim() ? ` (${a.label.trim()})` : ''}`)
      .join(' · ');
    lines.push(`> Fechas ancla: ${anchorSummary}`);
  }
  lines.push('');

  lines.push('| Destino | Quién | Mes / Fechas | Días | Tipo | Presupuesto | Estado | Notas |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');

  if (state.trips.length === 0) {
    lines.push('| _Sin viajes registrados_ | - | - | 0 | - | $0 USD | - | - |');
  } else {
    const sortedTrips = [...state.trips].sort((a, b) => {
      const am = a.months.length ? Math.min(...a.months) : 99;
      const bm = b.months.length ? Math.min(...b.months) : 99;
      return am - bm;
    });

    sortedTrips.forEach((trip) => {
      const monthLabel = trip.dateRange?.trim()
        ? `${formatMonthsList(trip.months)} (${trip.dateRange.trim()})`
        : formatMonthsList(trip.months);
      const travelersLabel = displayPerson(
        trip.travelers || 'Los dos',
        state.coupleNames
      );
      const statusLabel = TRIP_STATUS_META[trip.status].label;
      const budget =
        Number(trip.budgetUsd) > 0
          ? `$${Number(trip.budgetUsd).toLocaleString('en-US')} USD`
          : 'Por definir';
      lines.push(
        `| ${escapeTableCell(trip.destination)} | ${escapeTableCell(travelersLabel)} | ${escapeTableCell(monthLabel)} | ${trip.days} | ${escapeTableCell(trip.type)} | ${budget} | ${escapeTableCell(statusLabel)} | ${escapeTableCell(trip.notes)} |`
      );
    });
  }
  lines.push('');

  // 4. Deseos 2027
  lines.push('## 🌟 Deseos 2027');
  lines.push('');
  if (state.wishes.length === 0) {
    lines.push('- _Sin deseos registrados._');
  } else {
    state.wishes.forEach((wish) => {
      const who = displayPerson(wish.author, state.coupleNames);
      lines.push(`- ⭐ "${wish.text.trim()}" · **${who}** _(${wish.category})_`);
    });
  }
  lines.push('');
  lines.push('---');
  lines.push(`_Recap 2026 · Plan 2027 (${coupleTitle})_`);

  return lines.join('\n');
}

export function serializeBackupJson(state: PlanState): string {
  return JSON.stringify(
    {
      ...state,
      updatedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function parseBackupJson(rawText: string): PlanState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('El archivo no tiene un formato JSON válido.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('El respaldo JSON está vacío o dañado.');
  }

  const candidate = parsed as Partial<PlanState>;
  if (!candidate.recap && !candidate.goals && !candidate.trips && !candidate.wishes) {
    throw new Error('Este archivo JSON no corresponde a Plan 2027.');
  }

  const fallback = createDefaultPlanState();
  const mergedAnchors = createDefaultMonthAnchors();
  if (candidate.monthAnchors && typeof candidate.monthAnchors === 'object') {
    ALL_MONTHS.forEach((m: MonthIndex) => {
      const entry = (candidate.monthAnchors as Record<number, unknown>)[m];
      if (entry && typeof entry === 'object') {
        const typed = entry as Partial<PlanState['monthAnchors'][MonthIndex]>;
        mergedAnchors[m] = {
          month: m,
          label: typeof typed.label === 'string' ? typed.label : '',
          isSpecial: Boolean(typed.isSpecial),
          isSample: Boolean(typed.isSample),
        };
      } else {
        mergedAnchors[m] = { month: m, label: '', isSpecial: false };
      }
    });
  }

  const coupleNames: [string, string] =
    Array.isArray(candidate.coupleNames) &&
    candidate.coupleNames.length >= 2 &&
    typeof candidate.coupleNames[0] === 'string' &&
    typeof candidate.coupleNames[1] === 'string'
      ? [candidate.coupleNames[0], candidate.coupleNames[1]]
      : [...DEFAULT_COUPLE_NAMES];

  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    envelopeOpened:
      typeof candidate.envelopeOpened === 'boolean' ? candidate.envelopeOpened : true,
    coupleNames,
    recap: {
      awards: {
        bestTrip: candidate.recap?.awards?.bestTrip ?? fallback.recap.awards.bestTrip,
        bestFood: candidate.recap?.awards?.bestFood ?? fallback.recap.awards.bestFood,
        funniestMoment:
          candidate.recap?.awards?.funniestMoment ?? fallback.recap.awards.funniestMoment,
        biggestPride:
          candidate.recap?.awards?.biggestPride ?? fallback.recap.awards.biggestPride,
      },
      moments: Array.isArray(candidate.recap?.moments)
        ? candidate.recap.moments
        : fallback.recap.moments,
      reflections: {
        grateful: candidate.recap?.reflections?.grateful ?? '',
        learned: candidate.recap?.reflections?.learned ?? '',
        leaveBehind: candidate.recap?.reflections?.leaveBehind ?? '',
        isSample: Boolean(candidate.recap?.reflections?.isSample),
      },
    },
    goals: Array.isArray(candidate.goals) ? candidate.goals : fallback.goals,
    trips: Array.isArray(candidate.trips) ? candidate.trips : fallback.trips,
    monthAnchors: mergedAnchors,
    wishes: Array.isArray(candidate.wishes) ? candidate.wishes : fallback.wishes,
    ruletaDecks: {
      pelicula: candidate.ruletaDecks?.pelicula ?? DEFAULT_RULETA_DECKS.pelicula,
      bebida_piqueo:
        candidate.ruletaDecks?.bebida_piqueo ?? DEFAULT_RULETA_DECKS.bebida_piqueo,
      plan_navidad:
        candidate.ruletaDecks?.plan_navidad ?? DEFAULT_RULETA_DECKS.plan_navidad,
      pregunta: candidate.ruletaDecks?.pregunta ?? DEFAULT_RULETA_DECKS.pregunta,
    },
    triviaQuestions:
      Array.isArray(candidate.triviaQuestions) && candidate.triviaQuestions.length > 0
        ? candidate.triviaQuestions
        : fallback.triviaQuestions,
    triviaSession: candidate.triviaSession ?? fallback.triviaSession,
    ambiente: {
      ...fallback.ambiente,
      ...(candidate.ambiente ?? {}),
      fogataMode: false,
    },
  };
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
