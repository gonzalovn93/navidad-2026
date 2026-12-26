import {
  ALL_MONTHS,
  AWARD_META,
  displayPerson,
  formatCoupleLabel,
  formatCoupleMonogram,
  formatMonthsList,
  GOAL_CATEGORIES,
  GOAL_PRIORITY_META,
  hasCustomCoupleNames,
  MONTHS_FULL,
  MONTHS_SHORT,
  TRIP_STATUS_META,
} from '../data/defaultData';
import { AwardKey, PlanState } from '../types/plan';

interface PrintableKeepsakeProps {
  state: PlanState;
  hideBudget: boolean;
}

function splitBullets(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*✦]\s*/, '').trim())
    .filter((l) => l.length > 0);
}

export function PrintableKeepsake({
  state,
  hideBudget,
}: PrintableKeepsakeProps) {
  const coupleTitle = hasCustomCoupleNames(state.coupleNames)
    ? formatCoupleLabel(state.coupleNames)
    : 'Nuestro Cuaderno en Pareja';
  const monogram = formatCoupleMonogram(state.coupleNames);

  const sortedMoments = [...state.recap.moments].sort(
    (a, b) => a.month - b.month
  );
  const sortedTrips = [...state.trips].sort((a, b) => {
    const am = a.months.length ? Math.min(...a.months) : 99;
    const bm = b.months.length ? Math.min(...b.months) : 99;
    return am - bm;
  });

  const activeTrips = state.trips.filter(
    (t) => t.status === 'confirmado' || t.status === 'evaluacion'
  );
  const totalDays = activeTrips.reduce(
    (sum, t) => sum + (Number(t.days) || 0),
    0
  );
  const totalBudget = activeTrips.reduce(
    (sum, t) => sum + (Number(t.budgetUsd) || 0),
    0
  );

  const specialAnchors = ALL_MONTHS.map((m) => state.monthAnchors[m]).filter(
    (a) => a && a.isSpecial && a.label.trim()
  );

  return (
    <aside className="printable-keepsake" aria-hidden="true">
      <div className="print-cover-header">
        <div className="print-seal">{monogram}</div>
        <span className="print-kicker">✦ CIERRE DE AÑO EN PAREJA ✦</span>
        <h1>Recap 2026 · Plan 2027</h1>
        <p className="print-couple-name">{coupleTitle}</p>
      </div>

      {/* 1. Recap 2026 */}
      <section className="print-section">
        <div className="print-section-head">
          <h2>1. Nuestro 2026</h2>
          <span>Lo mejor que vivimos este año</span>
        </div>

        <div className="print-awards-grid">
          {(Object.keys(AWARD_META) as AwardKey[]).map((key) => {
            const meta = AWARD_META[key];
            const entry = state.recap.awards[key];
            return (
              <div key={key} className="print-award-box">
                <span className="print-eyebrow">
                  {meta.emoji} {meta.label}
                </span>
                <strong>{entry.title.trim() || 'Por completar'}</strong>
                {entry.detail.trim() && <p>{entry.detail}</p>}
              </div>
            );
          })}
        </div>

        {sortedMoments.length > 0 && (
          <div className="print-subcard">
            <h3>Línea de tiempo 2026 ({sortedMoments.length} recuerdos)</h3>
            <ul className="print-moments-list">
              {sortedMoments.map((m) => (
                <li key={m.id}>
                  <span className="print-month-tag">
                    {MONTHS_SHORT[m.month]}
                  </span>
                  <div className="print-moment-copy">
                    <strong>{m.title}</strong>
                    {m.note.trim() && <span> · {m.note}</span>}
                  </div>
                  <span className="print-owner-tag">
                    {displayPerson(m.suggestedBy, state.coupleNames)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="print-reflections-grid">
          {[
            {
              title: 'Lo que más agradecemos',
              lines: splitBullets(state.recap.reflections.grateful),
            },
            {
              title: 'Lo que aprendimos juntos',
              lines: splitBullets(state.recap.reflections.learned),
            },
            {
              title: 'Lo que dejamos atrás',
              lines: splitBullets(state.recap.reflections.leaveBehind),
            },
          ].map((col) => (
            <div key={col.title} className="print-reflection-box">
              <h4>{col.title}</h4>
              <ul>
                {col.lines.map((l, idx) => (
                  <li key={idx}>{l}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Metas 2027 */}
      <section className="print-section print-page-break">
        <div className="print-section-head">
          <h2>2. Nuestras Metas 2027</h2>
          <span>{state.goals.length} prioridades con primer paso concreto</span>
        </div>

        <div className="print-goals-categories">
          {GOAL_CATEGORIES.map((cat) => {
            const items = state.goals
              .filter((g) => g.category === cat.key)
              .sort((a, b) => a.order - b.order);
            if (items.length === 0) return null;
            return (
              <div key={cat.key} className="print-goal-group">
                <h3>
                  {cat.emoji} {cat.label}
                </h3>
                <ul>
                  {items.map((g) => (
                    <li key={g.id} className="print-goal-item">
                      <span className="print-checkbox">
                        {g.completed ? '✓' : ''}
                      </span>
                      <div className="print-goal-body">
                        <div className="print-goal-top">
                          <strong>{g.title}</strong>
                          <span className="print-goal-meta">
                            {displayPerson(g.owner, state.coupleNames)} ·{' '}
                            {GOAL_PRIORITY_META[g.priority].shortLabel} ·{' '}
                            {g.quarter}
                          </span>
                        </div>
                        {g.firstStep.trim() && (
                          <p>Primer paso: {g.firstStep}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Viajes 2027 & 4. Deseos */}
      <section className="print-section print-page-break">
        <div className="print-section-head">
          <h2>3. Mapa de Viajes 2027</h2>
          <span>
            {hideBudget
              ? `${totalDays} días estimados en ruta`
              : `${totalDays} días estimados · $${totalBudget.toLocaleString('en-US')} USD activos`}
          </span>
        </div>

        {specialAnchors.length > 0 && (
          <p className="print-anchors-bar">
            <strong>★ Fechas clave: </strong>
            {specialAnchors
              .map((a) => `${MONTHS_FULL[a.month]} (${a.label})`)
              .join(' · ')}
          </p>
        )}

        {sortedTrips.length > 0 && (
          <div className="print-trips-grid">
            {sortedTrips.map((t) => (
              <div key={t.id} className="print-trip-card">
                <div className="print-trip-head">
                  <strong>{t.destination}</strong>
                  <span>{TRIP_STATUS_META[t.status].badgeText}</span>
                </div>
                <div className="print-trip-facts">
                  <span>
                    {displayPerson(
                      t.travelers ?? 'Los dos',
                      state.coupleNames
                    )}
                  </span>
                  <span>
                    📅 {t.dateRange?.trim() || formatMonthsList(t.months)}
                  </span>
                  <span>⏱️ {t.days} días</span>
                  {!hideBudget && t.budgetUsd > 0 && (
                    <span>💵 ${t.budgetUsd.toLocaleString('en-US')} USD</span>
                  )}
                </div>
                {t.notes.trim() && <p>{t.notes}</p>}
              </div>
            ))}
          </div>
        )}

        {state.wishes.length > 0 && (
          <div className="print-wishes-block">
            <div className="print-section-head">
              <h2>4. Cápsula de Deseos 2027</h2>
              <span>{state.wishes.length} estrellas guardadas</span>
            </div>
            <div className="print-wishes-grid">
              {state.wishes.map((w) => (
                <div key={w.id} className="print-wish-card">
                  <p>“{w.text}”</p>
                  <span>
                    ✦ {displayPerson(w.author, state.coupleNames)} ·{' '}
                    {w.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <footer className="print-footer">
          Recap 2026 · Plan 2027 · {coupleTitle}
        </footer>
      </section>
    </aside>
  );
}
