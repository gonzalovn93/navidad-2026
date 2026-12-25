import { useState } from 'react';
import {
  ALL_MONTHS,
  AWARD_META,
  generateId,
  MONTHS_FULL,
  MONTHS_SHORT,
  PEOPLE,
} from '../data/defaultData';
import {
  AwardKey,
  MonthIndex,
  Person,
  Recap2026State,
  RecapMoment,
} from '../types/plan';

interface Recap2026ViewProps {
  recap: Recap2026State;
  onChange: (next: Recap2026State) => void;
}

interface MomentSlot {
  id: string;
  month: MonthIndex;
  suggestedBy: Person;
}

export function Recap2026View({ recap, onChange }: Recap2026ViewProps) {
  const [newSlot, setNewSlot] = useState<MomentSlot>(() => ({
    id: generateId('mom'),
    month: 11,
    suggestedBy: 'Los dos',
  }));

  const updateAward = (
    key: AwardKey,
    field: 'title' | 'detail',
    value: string
  ) => {
    onChange({
      ...recap,
      awards: {
        ...recap.awards,
        [key]: {
          ...recap.awards[key],
          [field]: value,
          isSample: false,
          updatedAt: Date.now(),
        },
      },
    });
  };

  const updateMoment = (id: string, patch: Partial<RecapMoment>) => {
    const now = Date.now();
    onChange({
      ...recap,
      moments: recap.moments.map((m) =>
        m.id === id ? { ...m, ...patch, isSample: false, updatedAt: now } : m
      ),
    });
  };

  const promoteSlot = (initial: { title?: string; note?: string }) => {
    const newMoment: RecapMoment = {
      id: newSlot.id,
      month: newSlot.month,
      title: initial.title ?? '',
      note: initial.note ?? '',
      suggestedBy: newSlot.suggestedBy,
      isSample: false,
      updatedAt: Date.now(),
    };
    onChange({
      ...recap,
      moments: [...recap.moments, newMoment],
    });
    setNewSlot((prev) => ({
      ...prev,
      id: generateId('mom'),
    }));
  };

  const deleteMoment = (id: string) => {
    onChange({
      ...recap,
      moments: recap.moments.filter((m) => m.id !== id),
    });
  };

  const updateReflection = (
    field: 'grateful' | 'learned' | 'leaveBehind',
    value: string
  ) => {
    const tsField = `${field}UpdatedAt` as
      | 'gratefulUpdatedAt'
      | 'learnedUpdatedAt'
      | 'leaveBehindUpdatedAt';
    onChange({
      ...recap,
      reflections: {
        ...recap.reflections,
        [field]: value,
        [tsField]: Date.now(),
        isSample: false,
      },
    });
  };

  const sortedMoments = [...recap.moments].sort((a, b) => a.month - b.month);

  return (
    <div className="section-stack">
      <header className="section-intro">
        <span className="section-pill">Etapa 1 · Memoria 2026</span>
        <h2>Recap 2026</h2>
        <p>
          Repaso del año: todo se guarda y sincroniza en vivo mientras escribes.
        </p>
      </header>

      {/* Top 4 del 2026 */}
      <section className="notebook-card" aria-labelledby="top4-heading">
        <div className="card-header-row">
          <div>
            <h3 id="top4-heading">🏆 Top 4 del 2026</h3>
            <p className="card-subtitle">Cuatro destacados del año.</p>
          </div>
        </div>

        <div className="awards-grid">
          {(Object.keys(AWARD_META) as AwardKey[]).map((key) => {
            const meta = AWARD_META[key];
            const entry = recap.awards[key];
            return (
              <div key={key} className="award-card">
                <div className="award-card-head">
                  <span className="award-emoji" aria-hidden="true">
                    {meta.emoji}
                  </span>
                  <span className="award-label">{meta.label}</span>
                  {entry.isSample && <span className="sample-tag">Ejemplo</span>}
                </div>
                <input
                  type="text"
                  className="input-paper input-award-title"
                  aria-label={`${meta.label} — título`}
                  value={entry.title}
                  placeholder={meta.placeholderTitle}
                  onChange={(e) => updateAward(key, 'title', e.target.value)}
                />
                <textarea
                  rows={2}
                  className="textarea-paper"
                  aria-label={`${meta.label} — detalle`}
                  value={entry.detail}
                  placeholder={meta.placeholderDetail}
                  onChange={(e) => updateAward(key, 'detail', e.target.value)}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Línea de tiempo 2026 — 100% live auto-save */}
      <section className="notebook-card" aria-labelledby="timeline-heading">
        <div className="card-header-row">
          <div>
            <h3 id="timeline-heading">🗓️ Línea de tiempo 2026</h3>
            <p className="card-subtitle">
              Edita o agrega momentos directo — se guardan al escribir.
            </p>
          </div>
          <span className="counter-chip">{recap.moments.length} recuerdos</span>
        </div>

        <ol className="timeline-list">
          {[
            ...sortedMoments.map((m) => ({
              isNew: false as const,
              id: m.id,
              moment: m,
            })),
            {
              isNew: true as const,
              id: newSlot.id,
              slot: newSlot,
            },
          ].map((row) => {
            const isNew = row.isNew;
            const moment = isNew ? null : row.moment;
            const monthVal = isNew ? row.slot.month : row.moment.month;
            const byVal = isNew ? row.slot.suggestedBy : row.moment.suggestedBy;

            return (
              <li
                key={row.id}
                className={`timeline-item timeline-item-live ${
                  isNew ? 'timeline-item-new' : ''
                }`}
              >
                <div className="timeline-month-col">
                  <select
                    className="timeline-month-select"
                    aria-label={isNew ? 'Mes del nuevo momento' : `Mes de ${moment?.title || 'momento'}`}
                    value={monthVal}
                    onChange={(e) => {
                      const nextMonth = Number(e.target.value) as MonthIndex;
                      if (isNew) {
                        setNewSlot((prev) => ({ ...prev, month: nextMonth }));
                      } else if (moment) {
                        updateMoment(moment.id, { month: nextMonth });
                      }
                    }}
                  >
                    {ALL_MONTHS.map((mi) => (
                      <option key={mi} value={mi}>
                        {MONTHS_SHORT[mi]} · {MONTHS_FULL[mi]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="timeline-body">
                  <div className="timeline-live-row">
                    <input
                      type="text"
                      className="input-paper input-goal-title field-grow"
                      aria-label={
                        isNew
                          ? 'Nuevo momento del 2026'
                          : `Título del momento ${moment?.title || ''}`
                      }
                      placeholder={
                        isNew
                          ? 'Escribe un momento del 2026... (se guarda al escribir)'
                          : 'Título del momento...'
                      }
                      value={moment ? moment.title : ''}
                      onChange={(e) => {
                        if (isNew) {
                          if (e.target.value) {
                            promoteSlot({ title: e.target.value });
                          }
                        } else if (moment) {
                          updateMoment(moment.id, { title: e.target.value });
                        }
                      }}
                    />

                    <select
                      className={`select-pill-sm person-${byVal
                        .toLowerCase()
                        .replace(' ', '-')}`}
                      aria-label={isNew ? 'Quién propone el nuevo momento' : 'Propuesto por'}
                      value={byVal}
                      onChange={(e) => {
                        const nextBy = e.target.value as Person;
                        if (isNew) {
                          setNewSlot((prev) => ({
                            ...prev,
                            suggestedBy: nextBy,
                          }));
                        } else if (moment) {
                          updateMoment(moment.id, { suggestedBy: nextBy });
                        }
                      }}
                    >
                      {PEOPLE.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>

                    {!isNew && moment && (
                      <button
                        type="button"
                        className="btn-icon-soft btn-danger-soft"
                        onClick={() => deleteMoment(moment.id)}
                        title="Eliminar momento"
                        aria-label={`Eliminar ${moment.title || 'momento'}`}
                      >
                        🗑️
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    className="input-paper input-goal-step"
                    aria-label={isNew ? 'Nota del nuevo momento' : 'Nota del momento'}
                    placeholder="Nota breve (opcional)"
                    value={moment ? moment.note : ''}
                    onChange={(e) => {
                      if (isNew) {
                        if (e.target.value) {
                          promoteSlot({ note: e.target.value });
                        }
                      } else if (moment) {
                        updateMoment(moment.id, { note: e.target.value });
                      }
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Reflexión de Navidad */}
      <section className="notebook-card" aria-labelledby="reflection-heading">
        <div className="card-header-row">
          <div>
            <h3 id="reflection-heading">🕯️ Reflexión de Navidad</h3>
            <p className="card-subtitle">Tres preguntas para cerrar el 2026.</p>
          </div>
          {recap.reflections.isSample && (
            <span className="sample-tag">Ejemplo</span>
          )}
        </div>

        <div className="reflections-grid">
          <label className="reflection-card">
            <span className="reflection-title">
              Lo que más agradecemos del 2026
            </span>
            <textarea
              rows={4}
              className="textarea-paper textarea-lined"
              placeholder="Salud, personas, momentos, logros..."
              value={recap.reflections.grateful}
              onChange={(e) => updateReflection('grateful', e.target.value)}
            />
          </label>

          <label className="reflection-card">
            <span className="reflection-title">Lo que aprendimos juntos</span>
            <textarea
              rows={4}
              className="textarea-paper textarea-lined"
              placeholder="Qué nos funcionó bien este año..."
              value={recap.reflections.learned}
              onChange={(e) => updateReflection('learned', e.target.value)}
            />
          </label>

          <label className="reflection-card">
            <span className="reflection-title">
              Lo que dejamos atrás en el 2026
            </span>
            <textarea
              rows={4}
              className="textarea-paper textarea-lined"
              placeholder="Hábitos o pendientes que no queremos repetir..."
              value={recap.reflections.leaveBehind}
              onChange={(e) => updateReflection('leaveBehind', e.target.value)}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
