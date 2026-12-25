import { useState } from 'react';
import {
  generateId,
  GOAL_CATEGORIES,
  GOAL_PRIORITY_META,
  GOAL_QUARTERS,
  PEOPLE,
} from '../data/defaultData';
import {
  GoalCategory,
  GoalItem,
  GoalPriority,
  GoalQuarter,
  Person,
} from '../types/plan';

interface Goals2027ViewProps {
  goals: GoalItem[];
  onChange: (next: GoalItem[]) => void;
}

interface SlotDefaults {
  id: string;
  owner: Person;
  priority: GoalPriority;
  quarter: GoalQuarter;
}

function makeInitialSlots(): Record<GoalCategory, SlotDefaults> {
  return {
    personal_chamba: {
      id: generateId('goal'),
      owner: 'Los dos',
      priority: 'clave',
      quarter: 'Q1',
    },
    salud: {
      id: generateId('goal'),
      owner: 'Los dos',
      priority: 'clave',
      quarter: 'Q1',
    },
    relacion: {
      id: generateId('goal'),
      owner: 'Los dos',
      priority: 'clave',
      quarter: 'Q1',
    },
    familia: {
      id: generateId('goal'),
      owner: 'Los dos',
      priority: 'clave',
      quarter: 'Q1',
    },
    social: {
      id: generateId('goal'),
      owner: 'Los dos',
      priority: 'importante',
      quarter: 'Q1',
    },
    finanzas: {
      id: generateId('goal'),
      owner: 'Los dos',
      priority: 'clave',
      quarter: 'Q1',
    },
  };
}

export function Goals2027View({ goals, onChange }: Goals2027ViewProps) {
  const [activeFilter, setActiveFilter] = useState<GoalCategory | 'all'>('all');
  const [slots, setSlots] =
    useState<Record<GoalCategory, SlotDefaults>>(makeInitialSlots);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const totalGoals = goals.length;
  const completedGoals = goals.filter((g) => g.completed).length;
  const claveGoals = goals.filter((g) => g.priority === 'clave').length;
  const pct =
    totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  const gonzaCount = goals.filter((g) => g.owner === 'Gonza').length;
  const anitaCount = goals.filter((g) => g.owner === 'Anita').length;
  const bothCount = goals.filter((g) => g.owner === 'Los dos').length;

  const updateGoal = (id: string, patch: Partial<GoalItem>) => {
    const now = Date.now();
    onChange(
      goals.map((g) =>
        g.id === id ? { ...g, ...patch, isSample: false, updatedAt: now } : g
      )
    );
  };

  const deleteGoal = (id: string) => {
    onChange(goals.filter((g) => g.id !== id));
  };

  /**
   * Promotes the trailing empty slot into a live GoalItem on the VERY FIRST
   * keystroke while preserving the exact same React `key` (slot.id), so the
   * input never loses focus and immediately auto-saves & syncs to the other device.
   */
  const promoteSlot = (
    cat: GoalCategory,
    initial: { title?: string; firstStep?: string }
  ) => {
    const slot = slots[cat];
    const catItems = goals.filter((g) => g.category === cat);
    const maxOrder = catItems.reduce((m, item) => Math.max(m, item.order), -1);

    const newGoal: GoalItem = {
      id: slot.id,
      category: cat,
      title: initial.title ?? '',
      firstStep: initial.firstStep ?? '',
      owner: slot.owner,
      priority: slot.priority,
      quarter: slot.quarter,
      completed: false,
      order: maxOrder + 1,
      isSample: false,
      updatedAt: Date.now(),
    };

    onChange([...goals, newGoal]);
    setSlots((prev) => ({
      ...prev,
      [cat]: {
        ...prev[cat],
        id: generateId('goal'),
      },
    }));
  };

  const updateSlotDefaults = (
    cat: GoalCategory,
    patch: Partial<Omit<SlotDefaults, 'id'>>
  ) => {
    setSlots((prev) => ({
      ...prev,
      [cat]: { ...prev[cat], ...patch },
    }));
  };

  const reorderWithinCategory = (
    cat: GoalCategory,
    sourceId: string,
    targetIndex: number
  ) => {
    const catList = goals
      .filter((g) => g.category === cat)
      .sort((a, b) => a.order - b.order);

    const currentIndex = catList.findIndex((g) => g.id === sourceId);
    if (
      currentIndex === -1 ||
      targetIndex < 0 ||
      targetIndex >= catList.length ||
      currentIndex === targetIndex
    ) {
      return;
    }

    const updated = [...catList];
    const [moved] = updated.splice(currentIndex, 1);
    updated.splice(targetIndex, 0, moved);

    const orderMap = new Map<string, number>();
    updated.forEach((item, idx) => orderMap.set(item.id, idx));

    const now = Date.now();
    onChange(
      goals.map((g) =>
        orderMap.has(g.id)
          ? { ...g, order: orderMap.get(g.id)!, updatedAt: now }
          : g
      )
    );
  };

  const visibleCategories =
    activeFilter === 'all'
      ? GOAL_CATEGORIES
      : GOAL_CATEGORIES.filter((c) => c.key === activeFilter);

  return (
    <div className="section-stack">
      <header className="section-intro">
        <span className="section-pill">Etapa 2 · Plan 2027</span>
        <h2>Metas 2027</h2>
        <p>
          Escribe directo en cualquier categoría — se guarda y sincroniza
          automáticamente mientras escribes.
        </p>
      </header>

      {/* Summary progress bar */}
      <section className="summary-strip" aria-label="Resumen de metas 2027">
        <div className="summary-stat">
          <span className="summary-label">Progreso</span>
          <strong className="summary-value">
            {completedGoals} / {totalGoals} listas ({pct}%)
          </strong>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="summary-stat">
          <span className="summary-label">Prioridad máxima</span>
          <strong className="summary-value">🔥 {claveGoals} Clave 2027</strong>
          <span className="summary-hint">Foco principal del año</span>
        </div>
        <div className="summary-stat">
          <span className="summary-label">Responsables</span>
          <strong className="summary-value">
            Los dos: {bothCount} · Gonza: {gonzaCount} · Anita: {anitaCount}
          </strong>
          <span className="summary-hint">Distribución actual</span>
        </div>
      </section>

      {/* Category filter pills */}
      <div
        className="filter-pills-row"
        role="tablist"
        aria-label="Filtrar metas por categoría"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeFilter === 'all'}
          className={`filter-pill ${activeFilter === 'all' ? 'is-active' : ''}`}
          onClick={() => setActiveFilter('all')}
        >
          ✨ Todas <span className="pill-count">{totalGoals}</span>
        </button>
        {GOAL_CATEGORIES.map((cat) => {
          const count = goals.filter((g) => g.category === cat.key).length;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={activeFilter === cat.key}
              className={`filter-pill ${activeFilter === cat.key ? 'is-active' : ''}`}
              onClick={() => setActiveFilter(cat.key)}
            >
              {cat.emoji} {cat.label} <span className="pill-count">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Category buckets */}
      <div className="buckets-stack">
        {visibleCategories.map((cat) => {
          const catGoals = goals
            .filter((g) => g.category === cat.key)
            .sort((a, b) => a.order - b.order);
          const catDone = catGoals.filter((g) => g.completed).length;
          const slot = slots[cat.key];

          return (
            <section
              key={cat.key}
              className="notebook-card goal-bucket"
              data-category={cat.key}
              aria-labelledby={`cat-heading-${cat.key}`}
            >
              <div className="card-header-row">
                <div>
                  <h3 id={`cat-heading-${cat.key}`}>
                    {cat.emoji} {cat.label}
                  </h3>
                  <p className="card-subtitle">{cat.subtitle}</p>
                </div>
                <span className="counter-chip">
                  {catDone}/{catGoals.length} listas
                </span>
              </div>

              <ul className="goal-list">
                {[
                  ...catGoals.map((goal, idx) => ({
                    isNew: false as const,
                    id: goal.id,
                    goal,
                    idx,
                  })),
                  {
                    isNew: true as const,
                    id: slot.id,
                    slot,
                  },
                ].map((row) => {
                  const isNew = row.isNew;
                  const goal = isNew ? null : row.goal;
                  const idx = isNew ? catGoals.length : row.idx;
                  const ownerVal = isNew ? row.slot.owner : row.goal.owner;
                  const prioVal = isNew ? row.slot.priority : row.goal.priority;
                  const quarterVal = isNew
                    ? row.slot.quarter
                    : row.goal.quarter;

                  return (
                    <li
                      key={row.id}
                      className={`goal-row goal-row-live ${
                        isNew ? 'goal-row-new' : ''
                      } ${goal?.completed ? 'is-completed' : ''} ${
                        goal && draggingId === goal.id ? 'is-dragging' : ''
                      }`}
                      data-testid={
                        isNew ? `new-goal-slot-${cat.key}` : undefined
                      }
                      draggable={!isNew}
                      onDragStart={() => {
                        if (goal) setDraggingId(goal.id);
                      }}
                      onDragOver={(e) => {
                        if (!isNew) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        if (!isNew && goal) {
                          e.preventDefault();
                          if (draggingId && draggingId !== goal.id) {
                            reorderWithinCategory(cat.key, draggingId, idx);
                          }
                          setDraggingId(null);
                        }
                      }}
                      onDragEnd={() => setDraggingId(null)}
                    >
                      <button
                        type="button"
                        className={`goal-check ${
                          isNew
                            ? 'goal-check-add'
                            : goal?.completed
                              ? 'is-checked'
                              : ''
                        }`}
                        disabled={isNew}
                        tabIndex={isNew ? -1 : 0}
                        onClick={() => {
                          if (goal) {
                            updateGoal(goal.id, { completed: !goal.completed });
                          }
                        }}
                        aria-label={
                          isNew
                            ? undefined
                            : goal?.completed
                              ? `Desmarcar meta ${goal.title || 'sin título'}`
                              : `Marcar como cumplida ${goal?.title || 'sin título'}`
                        }
                        aria-hidden={isNew ? true : undefined}
                        aria-pressed={goal ? goal.completed : undefined}
                      >
                        {isNew ? '+' : goal?.completed ? '✓' : ''}
                      </button>

                      <div className="goal-live-fields">
                        <div className="goal-live-inputs">
                          <input
                            type="text"
                            className="input-paper input-goal-title"
                            aria-label={
                              isNew
                                ? `Nueva meta en ${cat.label}`
                                : `Meta en ${cat.label}`
                            }
                            placeholder={
                              isNew
                                ? `Escribe una meta en ${cat.label}... (se guarda al escribir)`
                                : `Meta en ${cat.label}...`
                            }
                            value={goal ? goal.title : ''}
                            onChange={(e) => {
                              if (isNew) {
                                if (e.target.value) {
                                  promoteSlot(cat.key, {
                                    title: e.target.value,
                                  });
                                }
                              } else if (goal) {
                                updateGoal(goal.id, { title: e.target.value });
                              }
                            }}
                          />
                          <input
                            type="text"
                            className="input-paper input-goal-step"
                            aria-label={
                              isNew
                                ? `Primer paso concreto para ${cat.label}`
                                : `Primer paso para ${goal?.title || cat.label}`
                            }
                            placeholder="Primer paso concreto o hábito..."
                            value={goal ? goal.firstStep : ''}
                            onChange={(e) => {
                              if (isNew) {
                                if (e.target.value) {
                                  promoteSlot(cat.key, {
                                    firstStep: e.target.value,
                                  });
                                }
                              } else if (goal) {
                                updateGoal(goal.id, {
                                  firstStep: e.target.value,
                                });
                              }
                            }}
                          />
                        </div>

                        <div className="goal-live-meta">
                          <select
                            className={`select-pill-sm person-${ownerVal
                              .toLowerCase()
                              .replace(' ', '-')}`}
                            aria-label={
                              isNew
                                ? `Responsable en ${cat.label}`
                                : `Responsable de ${goal?.title || cat.label}`
                            }
                            value={ownerVal}
                            onChange={(e) => {
                              const nextOwner = e.target.value as Person;
                              if (isNew) {
                                updateSlotDefaults(cat.key, {
                                  owner: nextOwner,
                                });
                              } else if (goal) {
                                updateGoal(goal.id, { owner: nextOwner });
                              }
                            }}
                          >
                            {PEOPLE.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>

                          <select
                            className={`select-pill-sm prio-${prioVal}`}
                            aria-label={
                              isNew
                                ? `Prioridad en ${cat.label}`
                                : `Prioridad de ${goal?.title || cat.label}`
                            }
                            value={prioVal}
                            onChange={(e) => {
                              const nextPrio = e.target.value as GoalPriority;
                              if (isNew) {
                                updateSlotDefaults(cat.key, {
                                  priority: nextPrio,
                                });
                              } else if (goal) {
                                updateGoal(goal.id, { priority: nextPrio });
                              }
                            }}
                          >
                            {(
                              Object.keys(GOAL_PRIORITY_META) as GoalPriority[]
                            ).map((pk) => (
                              <option key={pk} value={pk}>
                                {GOAL_PRIORITY_META[pk].label}
                              </option>
                            ))}
                          </select>

                          <select
                            className="select-pill-sm quarter-pill"
                            aria-label={
                              isNew
                                ? `Trimestre en ${cat.label}`
                                : `Trimestre de ${goal?.title || cat.label}`
                            }
                            value={quarterVal}
                            onChange={(e) => {
                              const nextQ = e.target.value as GoalQuarter;
                              if (isNew) {
                                updateSlotDefaults(cat.key, { quarter: nextQ });
                              } else if (goal) {
                                updateGoal(goal.id, { quarter: nextQ });
                              }
                            }}
                          >
                            {GOAL_QUARTERS.map((q) => (
                              <option key={q} value={q}>
                                {q}
                              </option>
                            ))}
                          </select>

                          {goal?.isSample && (
                            <span className="sample-tag">Ejemplo</span>
                          )}
                        </div>
                      </div>

                      {!isNew && goal && (
                        <div className="goal-actions">
                          <span
                            className="drag-handle"
                            title="Arrastrar para reordenar"
                            aria-hidden="true"
                          >
                            ⋮⋮
                          </span>
                          <button
                            type="button"
                            className="btn-icon-soft"
                            disabled={idx === 0}
                            onClick={() =>
                              reorderWithinCategory(cat.key, goal.id, idx - 1)
                            }
                            title="Subir meta"
                            aria-label={`Subir ${goal.title || 'meta'}`}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="btn-icon-soft"
                            disabled={idx === catGoals.length - 1}
                            onClick={() =>
                              reorderWithinCategory(cat.key, goal.id, idx + 1)
                            }
                            title="Bajar meta"
                            aria-label={`Bajar ${goal.title || 'meta'}`}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="btn-icon-soft btn-danger-soft"
                            onClick={() => deleteGoal(goal.id)}
                            title="Eliminar meta"
                            aria-label={`Eliminar ${goal.title || 'meta'}`}
                          >
                            🗑️
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
