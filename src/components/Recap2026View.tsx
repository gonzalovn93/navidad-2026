import { useEffect, useMemo, useState } from 'react';
import {
  ALL_MONTHS,
  AWARD_META,
  displayPerson,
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
import { AutoTextarea } from './AutoTextarea';

interface Recap2026ViewProps {
  recap: Recap2026State;
  coupleNames?: [string, string];
  isEditMode: boolean;
  onChange: (next: Recap2026State) => void;
}

interface MomentSlot {
  id: string;
  month: MonthIndex;
  suggestedBy: Person;
}

function parseReflectionLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*✦]\s*/, '').trim())
    .filter((line) => line.length > 0);
}

export function Recap2026View({
  recap,
  coupleNames,
  isEditMode,
  onChange,
}: Recap2026ViewProps) {
  const [newSlot, setNewSlot] = useState<MomentSlot>(() => ({
    id: generateId('mom'),
    month: 11,
    suggestedBy: 'Los dos',
  }));
  const [personFilter, setPersonFilter] = useState<Person | 'all'>('all');
  const [editingAward, setEditingAward] = useState<AwardKey | null>(null);
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);
  const [editingReflections, setEditingReflections] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      setEditingAward(null);
      setEditingMomentId(null);
      setEditingReflections(false);
    }
  }, [isEditMode]);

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

  const handleQuickAddMoment = () => {
    const id = generateId('mom');
    const created: RecapMoment = {
      id,
      month: 11,
      title: '',
      note: '',
      suggestedBy: personFilter === 'all' ? 'Los dos' : personFilter,
      isSample: false,
      updatedAt: Date.now(),
    };
    onChange({
      ...recap,
      moments: [...recap.moments, created],
    });
    setEditingMomentId(id);
  };

  const deleteMoment = (id: string) => {
    onChange({
      ...recap,
      moments: recap.moments.filter((m) => m.id !== id),
    });
    if (editingMomentId === id) {
      setEditingMomentId(null);
    }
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

  const sortedMoments = useMemo(
    () => [...recap.moments].sort((a, b) => a.month - b.month),
    [recap.moments]
  );

  const filteredMoments = useMemo(
    () =>
      personFilter === 'all'
        ? sortedMoments
        : sortedMoments.filter((m) => m.suggestedBy === personFilter),
    [sortedMoments, personFilter]
  );

  const groupedByMonth = useMemo(() => {
    const groups: Array<{ month: MonthIndex; items: RecapMoment[] }> = [];
    for (const m of ALL_MONTHS) {
      const items = filteredMoments.filter((item) => item.month === m);
      if (items.length > 0) {
        groups.push({ month: m, items });
      }
    }
    return groups;
  }, [filteredMoments]);

  const reflectionBlocks: Array<{
    field: 'grateful' | 'learned' | 'leaveBehind';
    icon: string;
    title: string;
    placeholder: string;
    value: string;
  }> = [
    {
      field: 'grateful',
      icon: '🙏',
      title: 'Lo que más agradecemos del 2026',
      placeholder: 'Salud, personas, momentos, logros...',
      value: recap.reflections.grateful,
    },
    {
      field: 'learned',
      icon: '🌱',
      title: 'Lo que aprendimos juntos',
      placeholder: 'Qué nos funcionó bien este año...',
      value: recap.reflections.learned,
    },
    {
      field: 'leaveBehind',
      icon: '🍃',
      title: 'Lo que dejamos atrás en el 2026',
      placeholder: 'Hábitos o pendientes que no queremos repetir...',
      value: recap.reflections.leaveBehind,
    },
  ];

  return (
    <div className="section-stack">
      <header className="section-intro">
        <span className="section-pill">Etapa 1 · Memoria 2026</span>
        <h2>Recap 2026</h2>
        <p>
          {isEditMode
            ? 'Modo edición activo. Todo cambio que hagas se guarda al instante.'
            : 'Lo mejor que vivimos este año, ordenado mes a mes para recordarlo juntos.'}
        </p>
      </header>

      {/* Top 4 del 2026 */}
      <section className="notebook-card" aria-labelledby="top4-heading">
        <div className="card-header-row">
          <div>
            <h3 id="top4-heading">🏆 Top 4 del 2026</h3>
            <p className="card-subtitle">Los cuatro favoritos que marcaron nuestro año.</p>
          </div>
        </div>

        <div className="awards-grid">
          {(Object.keys(AWARD_META) as AwardKey[]).map((key) => {
            const meta = AWARD_META[key];
            const entry = recap.awards[key];
            const editingThis = isEditMode || editingAward === key;

            if (!editingThis) {
              return (
                <article key={key} className="award-plaque">
                  <div className="award-plaque-top">
                    <div className="award-plaque-meta">
                      <span className="award-medallion" aria-hidden="true">
                        {meta.emoji}
                      </span>
                      <div>
                        <span className="award-kicker">{meta.label}</span>
                        {entry.isSample && (
                          <span className="sample-tag">Ejemplo</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-quick-edit"
                      onClick={() => setEditingAward(key)}
                      aria-label={`Editar ${meta.label}`}
                      title="Editar destacado"
                    >
                      ✏️
                    </button>
                  </div>

                  <h4 className="award-winner-title">
                    {entry.title.trim() || meta.placeholderTitle}
                  </h4>

                  {entry.detail.trim() && (
                    <p className="award-winner-detail pretty-copy">
                      {entry.detail}
                    </p>
                  )}
                </article>
              );
            }

            return (
              <div key={key} className="award-card">
                <div className="award-plaque-top">
                  <div className="award-card-head">
                    <span className="award-emoji" aria-hidden="true">
                      {meta.emoji}
                    </span>
                    <span className="award-label">{meta.label}</span>
                    {entry.isSample && (
                      <span className="sample-tag">Ejemplo</span>
                    )}
                  </div>
                  {!isEditMode && (
                    <button
                      type="button"
                      className="btn-done-inline"
                      onClick={() => setEditingAward(null)}
                    >
                      ✓ Listo
                    </button>
                  )}
                </div>

                <AutoTextarea
                  rows={1}
                  className="is-serif-field"
                  aria-label={`${meta.label}: título`}
                  value={entry.title}
                  placeholder={meta.placeholderTitle}
                  onChange={(e) => updateAward(key, 'title', e.target.value)}
                />
                <AutoTextarea
                  rows={2}
                  aria-label={`${meta.label}: detalle`}
                  value={entry.detail}
                  placeholder={meta.placeholderDetail}
                  onChange={(e) => updateAward(key, 'detail', e.target.value)}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Línea de tiempo 2026 */}
      <section className="notebook-card" aria-labelledby="timeline-heading">
        <div className="card-header-row">
          <div>
            <h3 id="timeline-heading">🗓️ Línea de tiempo 2026</h3>
            <p className="card-subtitle">
              {isEditMode
                ? 'Suma o cambia cualquier recuerdo del año.'
                : 'Los momentos que marcaron cada mes del año.'}
            </p>
          </div>
          <span className="counter-chip">{recap.moments.length} recuerdos</span>
        </div>

        <div className="paper-filter-row">
          <div className="filter-pills-compact" role="tablist" aria-label="Filtrar recuerdos por persona">
            <button
              type="button"
              role="tab"
              aria-selected={personFilter === 'all'}
              className={`filter-pill-sm ${personFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setPersonFilter('all')}
            >
              Todos ({recap.moments.length})
            </button>
            {(['Los dos', 'Anita', 'Gonza'] as Person[]).map((p) => {
              const count = recap.moments.filter((m) => m.suggestedBy === p).length;
              return (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={personFilter === p}
                  className={`filter-pill-sm ${personFilter === p ? 'is-active' : ''}`}
                  onClick={() => setPersonFilter(p)}
                >
                  {displayPerson(p, coupleNames)} ({count})
                </button>
              );
            })}
          </div>

          {!isEditMode && (
            <button
              type="button"
              className="btn-ghost-dark btn-sm"
              onClick={handleQuickAddMoment}
            >
              + Agregar recuerdo
            </button>
          )}
        </div>

        {!isEditMode ? (
          groupedByMonth.length === 0 ? (
            <div className="empty-notebook">
              No hay recuerdos para este filtro todavía.
            </div>
          ) : (
            <div className="editorial-timeline">
              {groupedByMonth.map(({ month, items }) => (
                <div key={month} className="timeline-month-group">
                  <div className="timeline-month-rail">
                    <span className="timeline-month-pill">
                      {MONTHS_FULL[month]}
                    </span>
                    {items.length > 1 && (
                      <span className="timeline-month-count">
                        {items.length} hitos
                      </span>
                    )}
                  </div>

                  <div className="timeline-cards-col">
                    {items.map((moment) => {
                      const isQuickEditing = editingMomentId === moment.id;

                      if (isQuickEditing) {
                        return (
                          <div
                            key={moment.id}
                            className="timeline-item timeline-item-live"
                          >
                            <div className="timeline-month-col">
                              <select
                                className="timeline-month-select"
                                aria-label={`Mes de ${moment.title || 'momento'}`}
                                value={moment.month}
                                onChange={(e) =>
                                  updateMoment(moment.id, {
                                    month: Number(e.target.value) as MonthIndex,
                                  })
                                }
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
                                <select
                                  className={`select-pill-sm person-${moment.suggestedBy
                                    .toLowerCase()
                                    .replace(' ', '-')}`}
                                  aria-label="Propuesto por"
                                  value={moment.suggestedBy}
                                  onChange={(e) =>
                                    updateMoment(moment.id, {
                                      suggestedBy: e.target.value as Person,
                                    })
                                  }
                                >
                                  {PEOPLE.map((p) => (
                                    <option key={p} value={p}>
                                      {displayPerson(p, coupleNames)}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  className="btn-icon-soft btn-danger-soft"
                                  onClick={() => deleteMoment(moment.id)}
                                  title="Eliminar momento"
                                  aria-label={`Eliminar ${moment.title || 'momento'}`}
                                >
                                  🗑️
                                </button>

                                <button
                                  type="button"
                                  className="btn-done-inline"
                                  onClick={() => setEditingMomentId(null)}
                                >
                                  ✓ Listo
                                </button>
                              </div>

                              <div className="goal-edit-stack">
                                <AutoTextarea
                                  rows={1}
                                  className="is-title-field"
                                  autoFocus={!moment.title}
                                  aria-label="Título del momento"
                                  placeholder="Escribe el recuerdo o hito del 2026..."
                                  value={moment.title}
                                  onChange={(e) =>
                                    updateMoment(moment.id, {
                                      title: e.target.value,
                                    })
                                  }
                                />
                                <AutoTextarea
                                  rows={1}
                                  aria-label="Nota del momento"
                                  placeholder="Nota o detalle adicional (opcional)"
                                  value={moment.note}
                                  onChange={(e) =>
                                    updateMoment(moment.id, {
                                      note: e.target.value,
                                    })
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <article key={moment.id} className="timeline-read-card">
                          <div className="timeline-read-head">
                            <h4 className="timeline-read-title">
                              {moment.title.trim() || 'Recuerdo sin título'}
                            </h4>
                            <div className="timeline-read-badges">
                              <span
                                className={`person-pill person-${moment.suggestedBy
                                  .toLowerCase()
                                  .replace(' ', '-')}`}
                              >
                                {displayPerson(moment.suggestedBy, coupleNames)}
                              </span>
                              {moment.isSample && (
                                <span className="sample-tag">Ejemplo</span>
                              )}
                              <button
                                type="button"
                                className="btn-quick-edit"
                                onClick={() => setEditingMomentId(moment.id)}
                                aria-label={`Editar ${moment.title || 'recuerdo'}`}
                                title="Editar recuerdo"
                              >
                                ✏️
                              </button>
                            </div>
                          </div>

                          {moment.note.trim() && (
                            <p className="timeline-read-note pretty-copy">
                              {moment.note}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <ol className="timeline-list">
            {[
              ...filteredMoments.map((m) => ({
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
              const byVal = isNew
                ? row.slot.suggestedBy
                : row.moment.suggestedBy;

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
                      aria-label={
                        isNew
                          ? 'Mes del nuevo momento'
                          : `Mes de ${moment?.title || 'momento'}`
                      }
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
                      <select
                        className={`select-pill-sm person-${byVal
                          .toLowerCase()
                          .replace(' ', '-')}`}
                        aria-label={
                          isNew
                            ? 'Quién propone el nuevo momento'
                            : 'Propuesto por'
                        }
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
                            {displayPerson(p, coupleNames)}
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

                    <div className="goal-edit-stack">
                      <AutoTextarea
                        rows={1}
                        className="is-title-field"
                        aria-label={
                          isNew
                            ? 'Nuevo momento del 2026'
                            : `Título del momento ${moment?.title || ''}`
                        }
                        placeholder={
                          isNew
                            ? '+ Escribe un nuevo momento del 2026... (se guarda al escribir)'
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

                      <AutoTextarea
                        rows={1}
                        aria-label={
                          isNew
                            ? 'Nota del nuevo momento'
                            : 'Nota del momento'
                        }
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
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Reflexión de Cierre de Año */}
      <section className="notebook-card" aria-labelledby="reflection-heading">
        <div className="card-header-row">
          <div>
            <h3 id="reflection-heading">🕯️ Reflexión de Cierre de Año</h3>
            <p className="card-subtitle">
              Tres preguntas para cerrar el 2026 con gratitud y claridad.
            </p>
          </div>
          <div className="inline-btn-group">
            {recap.reflections.isSample && (
              <span className="sample-tag">Ejemplo</span>
            )}
            {!isEditMode && (
              <button
                type="button"
                className={
                  editingReflections ? 'btn-done-inline' : 'btn-quick-edit'
                }
                onClick={() => setEditingReflections((v) => !v)}
              >
                {editingReflections ? '✓ Listo' : '✏️ Editar reflexión'}
              </button>
            )}
          </div>
        </div>

        <div className="reflections-grid">
          {reflectionBlocks.map((block) => {
            const bullets = parseReflectionLines(block.value);
            const showEditor = isEditMode || editingReflections;

            if (!showEditor) {
              return (
                <article key={block.field} className="reflection-read-card">
                  <div className="reflection-card-head">
                    <span className="reflection-icon" aria-hidden="true">
                      {block.icon}
                    </span>
                    <h4 className="reflection-heading-serif">{block.title}</h4>
                  </div>

                  {bullets.length > 0 ? (
                    <ul className="reflection-bullet-list">
                      {bullets.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="card-subtitle">Sin notas registradas aún.</p>
                  )}
                </article>
              );
            }

            return (
              <label key={block.field} className="reflection-card">
                <span className="reflection-title">
                  {block.icon} {block.title}
                </span>
                <AutoTextarea
                  rows={4}
                  className="textarea-lined"
                  placeholder={block.placeholder}
                  value={block.value}
                  onChange={(e) =>
                    updateReflection(block.field, e.target.value)
                  }
                />
              </label>
            );
          })}
        </div>
      </section>
    </div>
  );
}
