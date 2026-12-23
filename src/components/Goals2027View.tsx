import { FormEvent, useState } from 'react';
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

interface QuickDraft {
  title: string;
  firstStep: string;
  owner: Person;
  priority: GoalPriority;
  quarter: GoalQuarter;
}

const DEFAULT_DRAFT: QuickDraft = {
  title: '',
  firstStep: '',
  owner: 'Los dos',
  priority: 'clave',
  quarter: 'Q1',
};

export function Goals2027View({ goals, onChange }: Goals2027ViewProps) {
  const [activeFilter, setActiveFilter] = useState<GoalCategory | 'all'>('all');
  const [drafts, setDrafts] = useState<Record<GoalCategory, QuickDraft>>({
    personal_chamba: { ...DEFAULT_DRAFT },
    salud: { ...DEFAULT_DRAFT },
    relacion: { ...DEFAULT_DRAFT },
    familia: { ...DEFAULT_DRAFT },
    finanzas: { ...DEFAULT_DRAFT },
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<
    QuickDraft & { category: GoalCategory }
  >({
    ...DEFAULT_DRAFT,
    category: 'personal_chamba',
  });

  const [draggingId, setDraggingId] = useState<string | null>(null);

  const totalGoals = goals.length;
  const completedGoals = goals.filter((g) => g.completed).length;
  const claveGoals = goals.filter((g) => g.priority === 'clave').length;
  const pct = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  const gonzaCount = goals.filter((g) => g.owner === 'Gonza').length;
  const anitaCount = goals.filter((g) => g.owner === 'Anita').length;
  const bothCount = goals.filter((g) => g.owner === 'Los dos').length;

  const updateDraft = (
    cat: GoalCategory,
    patch: Partial<QuickDraft>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [cat]: { ...prev[cat], ...patch },
    }));
  };

  const handleQuickAdd = (e: FormEvent, cat: GoalCategory) => {
    e.preventDefault();
    const draft = drafts[cat];
    const trimmed = draft.title.trim();
    if (!trimmed) return;

    const catItems = goals.filter((g) => g.category === cat);
    const maxOrder = catItems.reduce((m, item) => Math.max(m, item.order), -1);

    const newGoal: GoalItem = {
      id: generateId('goal'),
      category: cat,
      title: trimmed,
      firstStep: draft.firstStep.trim(),
      owner: draft.owner,
      priority: draft.priority,
      quarter: draft.quarter,
      completed: false,
      order: maxOrder + 1,
      isSample: false,
    };

    onChange([...goals, newGoal]);
    setDrafts((prev) => ({
      ...prev,
      [cat]: { ...prev[cat], title: '', firstStep: '' },
    }));
  };

  const toggleGoal = (id: string) => {
    onChange(
      goals.map((g) =>
        g.id === id ? { ...g, completed: !g.completed, isSample: false } : g
      )
    );
  };

  const deleteGoal = (id: string) => {
    onChange(goals.filter((g) => g.id !== id));
  };

  const startEdit = (goal: GoalItem) => {
    setEditingId(goal.id);
    setEditDraft({
      title: goal.title,
      firstStep: goal.firstStep,
      owner: goal.owner,
      priority: goal.priority,
      quarter: goal.quarter,
      category: goal.category,
    });
  };

  const saveEdit = (id: string) => {
    const trimmed = editDraft.title.trim();
    if (!trimmed) return;
    onChange(
      goals.map((g) =>
        g.id === id
          ? {
              ...g,
              title: trimmed,
              firstStep: editDraft.firstStep.trim(),
              owner: editDraft.owner,
              priority: editDraft.priority,
              quarter: editDraft.quarter,
              category: editDraft.category,
              isSample: false,
            }
          : g
      )
    );
    setEditingId(null);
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

    onChange(
      goals.map((g) =>
        orderMap.has(g.id) ? { ...g, order: orderMap.get(g.id)! } : g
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
          Objetivos por categoría con primer paso concreto, responsable, prioridad y trimestre.
        </p>
      </header>

      {/* Summary progress bar */}
      <section className="summary-strip" aria-label="Resumen de metas 2027">
        <div className="summary-stat">
          <span className="summary-label">Progreso</span>
          <strong className="summary-value">
            {completedGoals} / {totalGoals} listas ({pct}%)
          </strong>
          <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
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
      <div className="filter-pills-row" role="tablist" aria-label="Filtrar metas por categoría">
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
          const draft = drafts[cat.key];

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

              {/* Inline quick-add form for this bucket */}
              <form
                className="inline-add-box"
                onSubmit={(e) => handleQuickAdd(e, cat.key)}
              >
                <div className="goal-form-top">
                  <input
                    type="text"
                    className="input-paper field-grow"
                    aria-label={`Nueva meta en ${cat.label}`}
                    placeholder={`Agregar meta en ${cat.label}...`}
                    value={draft.title}
                    onChange={(e) =>
                      updateDraft(cat.key, { title: e.target.value })
                    }
                    required
                  />
                  <input
                    type="text"
                    className="input-paper field-grow"
                    aria-label={`Primer paso concreto para ${cat.label}`}
                    placeholder="Primer paso concreto o hábito semanal..."
                    value={draft.firstStep}
                    onChange={(e) =>
                      updateDraft(cat.key, { firstStep: e.target.value })
                    }
                  />
                </div>
                <div className="goal-form-controls">
                  <select
                    className="select-paper"
                    aria-label={`Responsable en ${cat.label}`}
                    value={draft.owner}
                    onChange={(e) =>
                      updateDraft(cat.key, { owner: e.target.value as Person })
                    }
                  >
                    {PEOPLE.map((p) => (
                      <option key={p} value={p}>
                        👤 {p}
                      </option>
                    ))}
                  </select>

                  <select
                    className="select-paper"
                    aria-label={`Prioridad en ${cat.label}`}
                    value={draft.priority}
                    onChange={(e) =>
                      updateDraft(cat.key, {
                        priority: e.target.value as GoalPriority,
                      })
                    }
                  >
                    <option value="clave">🔥 Clave 2027</option>
                    <option value="importante">⭐ Importante</option>
                    <option value="ojala">💭 Ojalá</option>
                  </select>

                  <select
                    className="select-paper"
                    aria-label={`Trimestre en ${cat.label}`}
                    value={draft.quarter}
                    onChange={(e) =>
                      updateDraft(cat.key, {
                        quarter: e.target.value as GoalQuarter,
                      })
                    }
                  >
                    {GOAL_QUARTERS.map((q) => (
                      <option key={q} value={q}>
                        🗓️ {q}
                      </option>
                    ))}
                  </select>

                  <button type="submit" className="btn-pine">
                    + Agregar meta
                  </button>
                </div>
              </form>

              {catGoals.length === 0 ? (
                <div className="empty-notebook">
                  Sin metas en {cat.label} aún.
                </div>
              ) : (
                <ul className="goal-list">
                  {catGoals.map((goal, idx) => {
                    const isEditing = editingId === goal.id;
                    const prioMeta = GOAL_PRIORITY_META[goal.priority];

                    return (
                      <li
                        key={goal.id}
                        className={`goal-row ${goal.completed ? 'is-completed' : ''} ${
                          draggingId === goal.id ? 'is-dragging' : ''
                        }`}
                        draggable={!isEditing}
                        onDragStart={() => setDraggingId(goal.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggingId && draggingId !== goal.id) {
                            reorderWithinCategory(cat.key, draggingId, idx);
                          }
                          setDraggingId(null);
                        }}
                        onDragEnd={() => setDraggingId(null)}
                      >
                        {isEditing ? (
                          <div className="edit-inline-panel field-grow">
                            <input
                              type="text"
                              className="input-paper"
                              aria-label="Editar título de meta"
                              value={editDraft.title}
                              onChange={(e) =>
                                setEditDraft((prev) => ({
                                  ...prev,
                                  title: e.target.value,
                                }))
                              }
                            />
                            <input
                              type="text"
                              className="input-paper"
                              aria-label="Editar primer paso"
                              placeholder="Primer paso concreto / hábito"
                              value={editDraft.firstStep}
                              onChange={(e) =>
                                setEditDraft((prev) => ({
                                  ...prev,
                                  firstStep: e.target.value,
                                }))
                              }
                            />
                            <div className="goal-form-controls">
                              <select
                                className="select-paper"
                                value={editDraft.category}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({
                                    ...prev,
                                    category: e.target.value as GoalCategory,
                                  }))
                                }
                              >
                                {GOAL_CATEGORIES.map((c) => (
                                  <option key={c.key} value={c.key}>
                                    {c.emoji} {c.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                className="select-paper"
                                value={editDraft.owner}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({
                                    ...prev,
                                    owner: e.target.value as Person,
                                  }))
                                }
                              >
                                {PEOPLE.map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              </select>
                              <select
                                className="select-paper"
                                value={editDraft.priority}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({
                                    ...prev,
                                    priority: e.target.value as GoalPriority,
                                  }))
                                }
                              >
                                <option value="clave">🔥 Clave 2027</option>
                                <option value="importante">⭐ Importante</option>
                                <option value="ojala">💭 Ojalá</option>
                              </select>
                              <select
                                className="select-paper"
                                value={editDraft.quarter}
                                onChange={(e) =>
                                  setEditDraft((prev) => ({
                                    ...prev,
                                    quarter: e.target.value as GoalQuarter,
                                  }))
                                }
                              >
                                {GOAL_QUARTERS.map((q) => (
                                  <option key={q} value={q}>
                                    {q}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="btn-pine btn-sm"
                                onClick={() => saveEdit(goal.id)}
                              >
                                Guardar
                              </button>
                              <button
                                type="button"
                                className="btn-ghost-dark btn-sm"
                                onClick={() => setEditingId(null)}
                              >
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              className={`goal-check ${goal.completed ? 'is-checked' : ''}`}
                              onClick={() => toggleGoal(goal.id)}
                              aria-label={
                                goal.completed
                                  ? `Desmarcar meta ${goal.title}`
                                  : `Marcar como cumplida ${goal.title}`
                              }
                              aria-pressed={goal.completed}
                            >
                              {goal.completed ? '✓' : ''}
                            </button>

                            <div className="goal-content">
                              <div className="goal-title-line">
                                <span className="goal-title">{goal.title}</span>
                                {goal.isSample && (
                                  <span className="sample-tag">Ejemplo</span>
                                )}
                              </div>
                              {goal.firstStep && (
                                <p className="goal-step">
                                  <strong>Primer paso:</strong> {goal.firstStep}
                                </p>
                              )}
                              <div className="goal-meta-pills">
                                <span
                                  className={`person-pill person-${goal.owner
                                    .toLowerCase()
                                    .replace(' ', '-')}`}
                                >
                                  {goal.owner}
                                </span>
                                <span className={`prio-pill prio-${goal.priority}`}>
                                  {prioMeta.label}
                                </span>
                                <span className="quarter-pill">{goal.quarter}</span>
                              </div>
                            </div>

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
                                aria-label={`Subir ${goal.title}`}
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
                                aria-label={`Bajar ${goal.title}`}
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                className="btn-icon-soft"
                                onClick={() => startEdit(goal)}
                                title="Editar meta"
                                aria-label={`Editar ${goal.title}`}
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
                                className="btn-icon-soft btn-danger-soft"
                                onClick={() => deleteGoal(goal.id)}
                                title="Eliminar meta"
                                aria-label={`Eliminar ${goal.title}`}
                              >
                                🗑️
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
