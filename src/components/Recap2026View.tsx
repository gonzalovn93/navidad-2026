import { FormEvent, useState } from 'react';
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

export function Recap2026View({ recap, onChange }: Recap2026ViewProps) {
  const [month, setMonth] = useState<MonthIndex>(11);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [suggestedBy, setSuggestedBy] = useState<Person>('Los dos');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMonth, setEditMonth] = useState<MonthIndex>(0);
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editBy, setEditBy] = useState<Person>('Los dos');

  const updateAward = (key: AwardKey, field: 'title' | 'detail', value: string) => {
    onChange({
      ...recap,
      awards: {
        ...recap.awards,
        [key]: {
          ...recap.awards[key],
          [field]: value,
          isSample: false,
        },
      },
    });
  };

  const handleAddMoment = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const newMoment: RecapMoment = {
      id: generateId('mom'),
      month,
      title: trimmed,
      note: note.trim(),
      suggestedBy,
      isSample: false,
    };
    onChange({
      ...recap,
      moments: [...recap.moments, newMoment],
    });
    setTitle('');
    setNote('');
  };

  const startEdit = (m: RecapMoment) => {
    setEditingId(m.id);
    setEditMonth(m.month);
    setEditTitle(m.title);
    setEditNote(m.note);
    setEditBy(m.suggestedBy);
  };

  const saveEdit = (id: string) => {
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    onChange({
      ...recap,
      moments: recap.moments.map((m) =>
        m.id === id
          ? {
              ...m,
              month: editMonth,
              title: trimmed,
              note: editNote.trim(),
              suggestedBy: editBy,
              isSample: false,
            }
          : m
      ),
    });
    setEditingId(null);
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
    onChange({
      ...recap,
      reflections: {
        ...recap.reflections,
        [field]: value,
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
          Repaso del año: hitos, recuerdos por mes y cierre antes de planificar el 2027.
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

      {/* Línea de tiempo */}
      <section className="notebook-card" aria-labelledby="timeline-heading">
        <div className="card-header-row">
          <div>
            <h3 id="timeline-heading">🗓️ Línea de tiempo 2026</h3>
            <p className="card-subtitle">
              Momentos e hitos del año ordenados por mes.
            </p>
          </div>
          <span className="counter-chip">{recap.moments.length} recuerdos</span>
        </div>

        <form className="inline-add-box" onSubmit={handleAddMoment}>
          <div className="form-grid-recap">
            <label className="field-block">
              <span>Mes</span>
              <select
                className="select-paper"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value) as MonthIndex)}
              >
                {ALL_MONTHS.map((m) => (
                  <option key={m} value={m}>
                    {MONTHS_FULL[m]}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-block field-grow">
              <span>Título</span>
              <input
                type="text"
                className="input-paper"
                placeholder="Ej: Escapada a Paracas"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>

            <label className="field-block">
              <span>Propuesto por</span>
              <select
                className="select-paper"
                value={suggestedBy}
                onChange={(e) => setSuggestedBy(e.target.value as Person)}
              >
                {PEOPLE.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="form-row-split">
            <input
              type="text"
              className="input-paper field-grow"
              placeholder="Nota breve (opcional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button type="submit" className="btn-pine">
              + Agregar momento
            </button>
          </div>
        </form>

        {sortedMoments.length === 0 ? (
          <div className="empty-notebook">Sin momentos registrados aún.</div>
        ) : (
          <ol className="timeline-list">
            {sortedMoments.map((m) => {
              const isEditing = editingId === m.id;
              return (
                <li key={m.id} className="timeline-item">
                  <div className="timeline-month-badge">{MONTHS_SHORT[m.month]}</div>
                  <div className="timeline-body">
                    {isEditing ? (
                      <div className="edit-inline-panel">
                        <div className="form-grid-recap">
                          <select
                            className="select-paper"
                            value={editMonth}
                            onChange={(e) =>
                              setEditMonth(Number(e.target.value) as MonthIndex)
                            }
                          >
                            {ALL_MONTHS.map((mi) => (
                              <option key={mi} value={mi}>
                                {MONTHS_FULL[mi]}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            className="input-paper field-grow"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                          />
                          <select
                            className="select-paper"
                            value={editBy}
                            onChange={(e) => setEditBy(e.target.value as Person)}
                          >
                            {PEOPLE.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          className="input-paper"
                          value={editNote}
                          placeholder="Nota del recuerdo"
                          onChange={(e) => setEditNote(e.target.value)}
                        />
                        <div className="inline-btn-group">
                          <button
                            type="button"
                            className="btn-pine btn-sm"
                            onClick={() => saveEdit(m.id)}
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
                        <div className="timeline-top-row">
                          <div className="timeline-title-wrap">
                            <h4>{m.title}</h4>
                            <span className={`person-pill person-${m.suggestedBy.toLowerCase().replace(' ', '-')}`}>
                              {m.suggestedBy}
                            </span>
                            {m.isSample && <span className="sample-tag">Ejemplo</span>}
                          </div>
                          <div className="icon-action-group">
                            <button
                              type="button"
                              className="btn-icon-soft"
                              onClick={() => startEdit(m)}
                              title="Editar momento"
                              aria-label={`Editar ${m.title}`}
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              className="btn-icon-soft btn-danger-soft"
                              onClick={() => deleteMoment(m.id)}
                              title="Eliminar momento"
                              aria-label={`Eliminar ${m.title}`}
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                        {m.note && <p className="timeline-note">{m.note}</p>}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Reflexión de Navidad */}
      <section className="notebook-card" aria-labelledby="reflection-heading">
        <div className="card-header-row">
          <div>
            <h3 id="reflection-heading">🕯️ Reflexión de Navidad</h3>
            <p className="card-subtitle">Tres preguntas para cerrar el 2026.</p>
          </div>
          {recap.reflections.isSample && <span className="sample-tag">Ejemplo</span>}
        </div>

        <div className="reflections-grid">
          <label className="reflection-card">
            <span className="reflection-title">Lo que más agradecemos del 2026</span>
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
            <span className="reflection-title">Lo que dejamos atrás en el 2026</span>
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
