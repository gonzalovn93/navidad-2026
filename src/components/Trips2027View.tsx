import { FormEvent, useState } from 'react';
import {
  ALL_MONTHS,
  formatMonthsList,
  generateId,
  MONTHS_FULL,
  MONTHS_SHORT,
  PEOPLE,
  TRIP_STATUS_META,
  TRIP_TYPES,
} from '../data/defaultData';
import {
  MonthAnchor,
  MonthIndex,
  Person,
  TripItem,
  TripStatus,
  TripType,
} from '../types/plan';

interface Trips2027ViewProps {
  trips: TripItem[];
  monthAnchors: Record<MonthIndex, MonthAnchor>;
  onTripsChange: (next: TripItem[]) => void;
  onAnchorsChange: (next: Record<MonthIndex, MonthAnchor>) => void;
}

export function Trips2027View({
  trips,
  monthAnchors,
  onTripsChange,
  onAnchorsChange,
}: Trips2027ViewProps) {
  const [destination, setDestination] = useState('');
  const [months, setMonths] = useState<MonthIndex[]>([3]);
  const [dateRange, setDateRange] = useState('');
  const [travelers, setTravelers] = useState<Person>('Los dos');
  const [days, setDays] = useState<string>('4');
  const [type, setType] = useState<TripType>('Escapada finde');
  const [budgetUsd, setBudgetUsd] = useState<string>('600');
  const [status, setStatus] = useState<TripStatus>('evaluacion');
  const [notes, setNotes] = useState('');

  const [statusFilter, setStatusFilter] = useState<TripStatus | 'all'>('all');
  const [editingAnchorMonth, setEditingAnchorMonth] =
    useState<MonthIndex | null>(null);
  const [anchorDraftLabel, setAnchorDraftLabel] = useState('');

  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [editTrip, setEditTrip] = useState<{
    destination: string;
    months: MonthIndex[];
    dateRange: string;
    travelers: Person;
    days: string;
    type: TripType;
    budgetUsd: string;
    status: TripStatus;
    notes: string;
  } | null>(null);

  // Live totals for Confirmado + En evaluación
  const activeTrips = trips.filter(
    (t) => t.status === 'confirmado' || t.status === 'evaluacion'
  );
  const confirmedTrips = trips.filter((t) => t.status === 'confirmado');
  const evalTrips = trips.filter((t) => t.status === 'evaluacion');
  const dreamTrips = trips.filter((t) => t.status === 'suenos');

  const bothTripsCount = activeTrips.filter(
    (t) => (t.travelers ?? 'Los dos') === 'Los dos'
  ).length;
  const anitaTripsCount = activeTrips.filter(
    (t) => t.travelers === 'Anita'
  ).length;
  const gonzaTripsCount = activeTrips.filter(
    (t) => t.travelers === 'Gonza'
  ).length;

  const totalActiveDays = activeTrips.reduce(
    (sum, t) => sum + (Number(t.days) || 0),
    0
  );
  const totalActiveBudget = activeTrips.reduce(
    (sum, t) => sum + (Number(t.budgetUsd) || 0),
    0
  );
  const confirmedBudget = confirmedTrips.reduce(
    (sum, t) => sum + (Number(t.budgetUsd) || 0),
    0
  );
  const unpricedCount = activeTrips.filter(
    (t) => !(Number(t.budgetUsd) > 0)
  ).length;

  const toggleFormMonth = (m: MonthIndex) => {
    setMonths((prev) =>
      prev.includes(m)
        ? prev.length > 1
          ? prev.filter((x) => x !== m)
          : prev
        : [...prev, m].sort((a, b) => a - b)
    );
  };

  const handleAddTrip = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = destination.trim();
    if (!trimmed) return;

    const newTrip: TripItem = {
      id: generateId('trip'),
      destination: trimmed,
      months: months.length ? months : [0],
      dateRange: dateRange.trim() || undefined,
      travelers,
      days: Math.max(1, Number(days) || 1),
      type,
      budgetUsd: Math.max(0, Number(budgetUsd) || 0),
      status,
      notes: notes.trim(),
      isSample: false,
    };

    onTripsChange([...trips, newTrip]);
    setDestination('');
    setDateRange('');
    setNotes('');
  };

  const openAnchorEditor = (m: MonthIndex) => {
    const existing = monthAnchors[m];
    setEditingAnchorMonth(m);
    setAnchorDraftLabel(existing?.label || '');
  };

  const saveAnchor = (m: MonthIndex, isSpecial: boolean, label: string) => {
    onAnchorsChange({
      ...monthAnchors,
      [m]: {
        month: m,
        isSpecial,
        label: isSpecial ? label.trim() || 'Fecha clave' : '',
        isSample: false,
      },
    });
    setEditingAnchorMonth(null);
  };

  const startTripEdit = (t: TripItem) => {
    setEditingTripId(t.id);
    setEditTrip({
      destination: t.destination,
      months: [...t.months],
      dateRange: t.dateRange ?? '',
      travelers: t.travelers ?? 'Los dos',
      days: String(t.days),
      type: t.type,
      budgetUsd: String(t.budgetUsd),
      status: t.status,
      notes: t.notes,
    });
  };

  const saveTripEdit = (id: string) => {
    if (!editTrip || !editTrip.destination.trim()) return;
    onTripsChange(
      trips.map((t) =>
        t.id === id
          ? {
              ...t,
              destination: editTrip.destination.trim(),
              months: editTrip.months.length ? editTrip.months : [0],
              dateRange: editTrip.dateRange.trim() || undefined,
              travelers: editTrip.travelers,
              days: Math.max(1, Number(editTrip.days) || 1),
              type: editTrip.type,
              budgetUsd: Math.max(0, Number(editTrip.budgetUsd) || 0),
              status: editTrip.status,
              notes: editTrip.notes.trim(),
              isSample: false,
            }
          : t
      )
    );
    setEditingTripId(null);
    setEditTrip(null);
  };

  const quickStatusChange = (id: string, nextStatus: TripStatus) => {
    onTripsChange(
      trips.map((t) =>
        t.id === id ? { ...t, status: nextStatus, isSample: false } : t
      )
    );
  };

  const deleteTrip = (id: string) => {
    onTripsChange(trips.filter((t) => t.id !== id));
  };

  const visibleTrips = [...trips]
    .filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter))
    .sort((a, b) => {
      const am = a.months.length ? Math.min(...a.months) : 99;
      const bm = b.months.length ? Math.min(...b.months) : 99;
      return am - bm;
    });

  return (
    <div className="section-stack">
      <header className="section-intro">
        <span className="section-pill">Etapa 3 · Calendario 2027</span>
        <h2>Viajes 2027</h2>
        <p>
          Mapa anual con los viajes y visitas en SF ya agendados, más espacios
          libres para planear nuevas escapadas y presupuesto en USD.
        </p>
      </header>

      {/* Live Budget & Days Summary Bar */}
      <section
        className="summary-strip"
        aria-label="Resumen de presupuesto y días de viaje 2027"
      >
        <div className="summary-stat">
          <span className="summary-label">Días de viaje (Confirmados + En eval.)</span>
          <strong className="summary-value" data-testid="trips-total-days">
            🗓️ {totalActiveDays}{' '}
            {totalActiveDays === 1 ? 'día estimado' : 'días estimados'}
          </strong>
          <span className="summary-hint">
            {confirmedTrips.length}{' '}
            {confirmedTrips.length === 1 ? 'confirmado' : 'confirmados'} ·{' '}
            {evalTrips.length} en evaluación
          </span>
        </div>
        <div className="summary-stat">
          <span className="summary-label">Presupuesto aprox. (Confirmados + En eval.)</span>
          <strong className="summary-value" data-testid="trips-total-budget">
            💵 ${totalActiveBudget.toLocaleString('en-US')} USD
          </strong>
          <span className="summary-hint">
            {unpricedCount > 0
              ? `Confirmados: $${confirmedBudget.toLocaleString('en-US')} · ${unpricedCount} sin monto aún`
              : `Solo confirmados: $${confirmedBudget.toLocaleString('en-US')} USD`}
          </span>
        </div>
        <div className="summary-stat">
          <span className="summary-label">Viajes activos por persona</span>
          <strong className="summary-value">
            Los dos: {bothTripsCount} · Anita: {anitaTripsCount} · Gonza:{' '}
            {gonzaTripsCount}
          </strong>
          <span className="summary-hint">
            🌠 {dreamTrips.length}{' '}
            {dreamTrips.length === 1 ? 'idea' : 'ideas'} en lista de sueños
          </span>
        </div>
      </section>

      {/* Visual 12-Month 2027 Timeline */}
      <section className="notebook-card" aria-labelledby="year-timeline-heading">
        <div className="card-header-row">
          <div>
            <h3 id="year-timeline-heading">📅 Calendario 2027 (Ene → Dic)</h3>
            <p className="card-subtitle">
              Las etiquetas doradas muestran visitas en SF y fechas clave. Toca ☆ para editar cualquier mes.
            </p>
          </div>
          <div className="legend-row" aria-label="Leyenda de estados">
            <span className="legend-dot legend-confirmado">Confirmado</span>
            <span className="legend-dot legend-evaluacion">En evaluación</span>
            <span className="legend-dot legend-suenos">Sueños</span>
          </div>
        </div>

        <div className="months-grid-12" data-testid="trips-12-month-timeline">
          {ALL_MONTHS.map((m) => {
            const monthTrips = trips.filter((t) => t.months.includes(m));
            const activeMonthTrips = monthTrips.filter(
              (t) => t.status !== 'suenos'
            );
            const activeDaysInMonth = activeMonthTrips.reduce(
              (sum, t) => sum + Math.round(t.days / Math.max(1, t.months.length)),
              0
            );
            const isOverloaded =
              activeMonthTrips.length >= 2 || activeDaysInMonth > 10;
            const anchor = monthAnchors[m];

            return (
              <div
                key={m}
                className={`month-tile ${anchor?.isSpecial ? 'is-anchor' : ''} ${
                  isOverloaded ? 'is-overloaded' : ''
                }`}
                data-month={m}
              >
                <div className="month-tile-head">
                  <span className="month-name">{MONTHS_SHORT[m]}</span>
                  <button
                    type="button"
                    className={`anchor-star-btn ${anchor?.isSpecial ? 'is-marked' : ''}`}
                    onClick={() => openAnchorEditor(m)}
                    title={`Marcar o editar fecha clave en ${MONTHS_FULL[m]}`}
                    aria-label={`Fecha ancla ${MONTHS_FULL[m]}`}
                  >
                    {anchor?.isSpecial ? '★' : '☆'}
                  </button>
                </div>

                {anchor?.isSpecial && (
                  <div className="month-anchor-badge" title={anchor.label}>
                    ★ {anchor.label || 'Fecha clave'}
                  </div>
                )}

                {isOverloaded && (
                  <div className="month-overload-tag">⚠️ Mes movido</div>
                )}

                <div className="month-trips-stack">
                  {monthTrips.length === 0 ? (
                    <span className="month-empty">Libre</span>
                  ) : (
                    monthTrips.map((t) => (
                      <span
                        key={t.id}
                        className={`month-trip-chip status-${t.status}`}
                        title={`${t.destination} · ${t.travelers ?? 'Los dos'}${
                          t.dateRange ? ` (${t.dateRange})` : ''
                        } · ${t.days} días`}
                      >
                        {t.destination}
                      </span>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {editingAnchorMonth !== null && (
          <div className="anchor-editor-bar">
            <div className="anchor-editor-title">
              ★ Fecha clave: <strong>{MONTHS_FULL[editingAnchorMonth]} 2027</strong>
            </div>
            <input
              type="text"
              className="input-paper field-grow"
              placeholder="Ej: Visita en SF / Aniversario / Feriado"
              value={anchorDraftLabel}
              onChange={(e) => setAnchorDraftLabel(e.target.value)}
            />
            <div className="inline-btn-group">
              <button
                type="button"
                className="btn-gold btn-sm"
                onClick={() =>
                  saveAnchor(editingAnchorMonth, true, anchorDraftLabel)
                }
              >
                Marcar como ancla
              </button>
              {monthAnchors[editingAnchorMonth]?.isSpecial && (
                <button
                  type="button"
                  className="btn-ghost-dark btn-sm"
                  onClick={() => saveAnchor(editingAnchorMonth, false, '')}
                >
                  Quitar marca
                </button>
              )}
              <button
                type="button"
                className="btn-ghost-dark btn-sm"
                onClick={() => setEditingAnchorMonth(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Quick-Add Trip Form */}
      <section className="notebook-card" aria-labelledby="add-trip-heading">
        <div className="card-header-row">
          <div>
            <h3 id="add-trip-heading">🧳 Nuevo viaje</h3>
            <p className="card-subtitle">
              Puedes seleccionar uno o varios meses tentativos.
            </p>
          </div>
        </div>

        <form className="inline-add-box" onSubmit={handleAddTrip}>
          <div className="trip-form-grid">
            <label className="field-block field-span-2">
              <span>Destino</span>
              <input
                type="text"
                className="input-paper"
                placeholder="Ej: Cusco & Valle Sagrado, Napa, Mendoza..."
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                required
              />
            </label>

            <label className="field-block">
              <span>Fechas (opcional)</span>
              <input
                type="text"
                className="input-paper"
                placeholder="Ej: 14–18 Abr"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              />
            </label>

            <label className="field-block">
              <span>Quién viaja</span>
              <select
                className="select-paper"
                value={travelers}
                onChange={(e) => setTravelers(e.target.value as Person)}
              >
                {PEOPLE.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-block">
              <span>Días estimados</span>
              <input
                type="number"
                min={1}
                max={90}
                className="input-paper"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                required
              />
            </label>

            <label className="field-block">
              <span>Presupuesto aprox. (USD)</span>
              <input
                type="number"
                min={0}
                step={50}
                className="input-paper"
                value={budgetUsd}
                onChange={(e) => setBudgetUsd(e.target.value)}
                required
              />
            </label>

            <label className="field-block">
              <span>Tipo</span>
              <select
                className="select-paper"
                value={type}
                onChange={(e) => setType(e.target.value as TripType)}
              >
                {TRIP_TYPES.map((tt) => (
                  <option key={tt} value={tt}>
                    {tt}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-block">
              <span>Estado</span>
              <select
                className="select-paper"
                value={status}
                onChange={(e) => setStatus(e.target.value as TripStatus)}
              >
                <option value="confirmado">✅ Confirmado</option>
                <option value="evaluacion">🤔 En evaluación</option>
                <option value="suenos">🌠 Lista de sueños</option>
              </select>
            </label>
          </div>

          <div className="field-block">
            <span>Mes(es) tentativo(s)</span>
            <div className="month-picker-pills">
              {ALL_MONTHS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`month-pick-pill ${months.includes(m) ? 'is-selected' : ''}`}
                  onClick={() => toggleFormMonth(m)}
                  aria-pressed={months.includes(m)}
                >
                  {MONTHS_SHORT[m]}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row-split">
            <input
              type="text"
              className="input-paper field-grow"
              placeholder="Notas / ideas (vuelos, hotel, fechas clave...)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <button type="submit" className="btn-pine">
              + Agregar viaje
            </button>
          </div>
        </form>
      </section>

      {/* Trip Cards */}
      <section className="notebook-card" aria-labelledby="trips-list-heading">
        <div className="card-header-row">
          <div>
            <h3 id="trips-list-heading">🗺️ Lista de viajes</h3>
            <p className="card-subtitle">
              Toca ✏️ en cualquier viaje para agregar presupuesto USD o ajustar fechas.
            </p>
          </div>
          <div className="filter-pills-compact">
            <button
              type="button"
              className={`filter-pill-sm ${statusFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Todos ({trips.length})
            </button>
            <button
              type="button"
              className={`filter-pill-sm ${statusFilter === 'confirmado' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('confirmado')}
            >
              ✅ ({confirmedTrips.length})
            </button>
            <button
              type="button"
              className={`filter-pill-sm ${statusFilter === 'evaluacion' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('evaluacion')}
            >
              🤔 ({evalTrips.length})
            </button>
            <button
              type="button"
              className={`filter-pill-sm ${statusFilter === 'suenos' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('suenos')}
            >
              🌠 ({dreamTrips.length})
            </button>
          </div>
        </div>

        {visibleTrips.length === 0 ? (
          <div className="empty-notebook">Sin viajes en este filtro.</div>
        ) : (
          <div className="trips-cards-grid">
            {visibleTrips.map((trip) => {
              const isEditing = editingTripId === trip.id && editTrip !== null;
              const who = trip.travelers ?? 'Los dos';

              return (
                <article
                  key={trip.id}
                  className={`trip-card status-border-${trip.status}`}
                >
                  {isEditing ? (
                    <div className="edit-inline-panel">
                      <input
                        type="text"
                        className="input-paper"
                        value={editTrip.destination}
                        onChange={(e) =>
                          setEditTrip({ ...editTrip, destination: e.target.value })
                        }
                      />
                      <div className="trip-edit-row">
                        <input
                          type="text"
                          className="input-paper"
                          placeholder="Fechas (ej. 9–12 Jul)"
                          value={editTrip.dateRange}
                          onChange={(e) =>
                            setEditTrip({ ...editTrip, dateRange: e.target.value })
                          }
                          aria-label="Editar fechas"
                        />
                        <select
                          className="select-paper"
                          value={editTrip.travelers}
                          onChange={(e) =>
                            setEditTrip({
                              ...editTrip,
                              travelers: e.target.value as Person,
                            })
                          }
                          aria-label="Editar quién viaja"
                        >
                          {PEOPLE.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="trip-edit-row">
                        <input
                          type="number"
                          min={1}
                          className="input-paper"
                          value={editTrip.days}
                          onChange={(e) =>
                            setEditTrip({ ...editTrip, days: e.target.value })
                          }
                          aria-label="Editar días"
                        />
                        <input
                          type="number"
                          min={0}
                          step={50}
                          className="input-paper"
                          value={editTrip.budgetUsd}
                          onChange={(e) =>
                            setEditTrip({ ...editTrip, budgetUsd: e.target.value })
                          }
                          aria-label="Editar presupuesto USD"
                        />
                      </div>
                      <div className="trip-edit-row">
                        <select
                          className="select-paper"
                          value={editTrip.type}
                          onChange={(e) =>
                            setEditTrip({
                              ...editTrip,
                              type: e.target.value as TripType,
                            })
                          }
                        >
                          {TRIP_TYPES.map((tt) => (
                            <option key={tt} value={tt}>
                              {tt}
                            </option>
                          ))}
                        </select>
                        <select
                          className="select-paper"
                          value={editTrip.status}
                          onChange={(e) =>
                            setEditTrip({
                              ...editTrip,
                              status: e.target.value as TripStatus,
                            })
                          }
                        >
                          <option value="confirmado">✅ Confirmado</option>
                          <option value="evaluacion">🤔 En evaluación</option>
                          <option value="suenos">🌠 Lista de sueños</option>
                        </select>
                      </div>
                      <div className="month-picker-pills compact">
                        {ALL_MONTHS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            className={`month-pick-pill ${
                              editTrip.months.includes(m) ? 'is-selected' : ''
                            }`}
                            onClick={() => {
                              const nextM = editTrip.months.includes(m)
                                ? editTrip.months.length > 1
                                  ? editTrip.months.filter((x) => x !== m)
                                  : editTrip.months
                                : [...editTrip.months, m].sort((a, b) => a - b);
                              setEditTrip({ ...editTrip, months: nextM });
                            }}
                          >
                            {MONTHS_SHORT[m]}
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={2}
                        className="textarea-paper"
                        value={editTrip.notes}
                        onChange={(e) =>
                          setEditTrip({ ...editTrip, notes: e.target.value })
                        }
                      />
                      <div className="inline-btn-group">
                        <button
                          type="button"
                          className="btn-pine btn-sm"
                          onClick={() => saveTripEdit(trip.id)}
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          className="btn-ghost-dark btn-sm"
                          onClick={() => {
                            setEditingTripId(null);
                            setEditTrip(null);
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="trip-card-top">
                        <div>
                          <h4>{trip.destination}</h4>
                          <div className="trip-badges">
                            <span
                              className={`person-pill person-${who
                                .toLowerCase()
                                .replace(' ', '-')}`}
                            >
                              {who}
                            </span>
                            <span className="quarter-pill">
                              📅{' '}
                              {trip.dateRange
                                ? trip.dateRange
                                : formatMonthsList(trip.months)}
                            </span>
                            <span className="type-pill">{trip.type}</span>
                            {trip.isSample && (
                              <span className="sample-tag">Ejemplo</span>
                            )}
                          </div>
                        </div>
                        <div className="icon-action-group">
                          <button
                            type="button"
                            className="btn-icon-soft"
                            onClick={() => startTripEdit(trip)}
                            title="Editar viaje"
                            aria-label={`Editar ${trip.destination}`}
                          >
                            ✏️
                          </button>
                          <button
                            type="button"
                            className="btn-icon-soft btn-danger-soft"
                            onClick={() => deleteTrip(trip.id)}
                            title="Eliminar viaje"
                            aria-label={`Eliminar ${trip.destination}`}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>

                      <div className="trip-metrics">
                        <span>
                          ⏱️ {trip.days} {trip.days === 1 ? 'día' : 'días'}
                        </span>
                        <span>
                          💵{' '}
                          {trip.budgetUsd > 0
                            ? `$${trip.budgetUsd.toLocaleString('en-US')} USD`
                            : 'Presupuesto por definir'}
                        </span>
                      </div>

                      {trip.notes && <p className="trip-notes">{trip.notes}</p>}

                      <div className="trip-card-footer">
                        <select
                          className={`status-select status-${trip.status}`}
                          aria-label={`Estado de ${trip.destination}`}
                          value={trip.status}
                          onChange={(e) =>
                            quickStatusChange(
                              trip.id,
                              e.target.value as TripStatus
                            )
                          }
                        >
                          {(Object.keys(TRIP_STATUS_META) as TripStatus[]).map(
                            (sk) => (
                              <option key={sk} value={sk}>
                                {TRIP_STATUS_META[sk].label}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
