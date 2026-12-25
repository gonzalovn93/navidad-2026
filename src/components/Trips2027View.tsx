import { useState } from 'react';
import {
  ALL_MONTHS,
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

interface TripSlot {
  id: string;
  months: MonthIndex[];
  travelers: Person;
  days: number;
  type: TripType;
  budgetUsd: number;
  status: TripStatus;
}

export function Trips2027View({
  trips,
  monthAnchors,
  onTripsChange,
  onAnchorsChange,
}: Trips2027ViewProps) {
  const [statusFilter, setStatusFilter] = useState<TripStatus | 'all'>('all');
  const [editingAnchorMonth, setEditingAnchorMonth] =
    useState<MonthIndex | null>(null);

  const [newSlot, setNewSlot] = useState<TripSlot>(() => ({
    id: generateId('trip'),
    months: [3],
    travelers: 'Los dos',
    days: 4,
    type: 'Escapada finde',
    budgetUsd: 0,
    status: 'evaluacion',
  }));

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

  const updateTrip = (id: string, patch: Partial<TripItem>) => {
    const now = Date.now();
    onTripsChange(
      trips.map((t) =>
        t.id === id ? { ...t, ...patch, isSample: false, updatedAt: now } : t
      )
    );
  };

  const promoteSlot = (initial: {
    destination?: string;
    dateRange?: string;
    notes?: string;
  }) => {
    const newTrip: TripItem = {
      id: newSlot.id,
      destination: initial.destination ?? '',
      months: newSlot.months.length ? newSlot.months : [3],
      dateRange: initial.dateRange,
      travelers: newSlot.travelers,
      days: newSlot.days,
      type: newSlot.type,
      budgetUsd: newSlot.budgetUsd,
      status: statusFilter === 'all' ? newSlot.status : statusFilter,
      notes: initial.notes ?? '',
      isSample: false,
      updatedAt: Date.now(),
    };
    onTripsChange([...trips, newTrip]);
    setNewSlot((prev) => ({
      ...prev,
      id: generateId('trip'),
    }));
  };

  const deleteTrip = (id: string) => {
    onTripsChange(trips.filter((t) => t.id !== id));
  };

  const updateAnchorLive = (m: MonthIndex, isSpecial: boolean, label: string) => {
    onAnchorsChange({
      ...monthAnchors,
      [m]: {
        month: m,
        isSpecial,
        label,
        isSample: false,
        updatedAt: Date.now(),
      },
    });
  };

  const visibleTrips = [...trips]
    .filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter))
    .sort((a, b) => {
      const am = a.months.length ? Math.min(...a.months) : 99;
      const bm = b.months.length ? Math.min(...b.months) : 99;
      return am - bm;
    });

  const activeAnchor =
    editingAnchorMonth !== null ? monthAnchors[editingAnchorMonth] : null;

  return (
    <div className="section-stack">
      <header className="section-intro">
        <span className="section-pill">Etapa 3 · Calendario 2027</span>
        <h2>Viajes 2027</h2>
        <p>
          Todos los cambios en fechas, viajes y presupuesto USD se guardan y
          sincronizan en vivo al escribir.
        </p>
      </header>

      {/* Live Budget & Days Summary Bar */}
      <section
        className="summary-strip"
        aria-label="Resumen de presupuesto y días de viaje 2027"
      >
        <div className="summary-stat">
          <span className="summary-label">
            Días de viaje (Confirmados + En eval.)
          </span>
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
          <span className="summary-label">
            Presupuesto aprox. (Confirmados + En eval.)
          </span>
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
              Las etiquetas doradas muestran visitas en SF y fechas clave. Toca
              ☆ en cualquier mes para editar al instante.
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
              (sum, t) =>
                sum + Math.round(t.days / Math.max(1, t.months.length)),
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
                    onClick={() =>
                      setEditingAnchorMonth((prev) => (prev === m ? null : m))
                    }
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
                        {t.destination || 'Nuevo viaje'}
                      </span>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {editingAnchorMonth !== null && activeAnchor && (
          <div className="anchor-editor-bar">
            <div className="anchor-editor-title">
              ★ Fecha clave:{' '}
              <strong>{MONTHS_FULL[editingAnchorMonth]} 2027</strong>
            </div>
            <input
              type="text"
              className="input-paper field-grow"
              aria-label={`Etiqueta ancla para ${MONTHS_FULL[editingAnchorMonth]}`}
              placeholder="Ej: Visita en SF / Aniversario / Feriado (se guarda al escribir)"
              value={activeAnchor.label}
              onChange={(e) =>
                updateAnchorLive(
                  editingAnchorMonth,
                  e.target.value.trim().length > 0,
                  e.target.value
                )
              }
            />
            <div className="inline-btn-group">
              {activeAnchor.isSpecial && (
                <button
                  type="button"
                  className="btn-ghost-dark btn-sm"
                  onClick={() => {
                    updateAnchorLive(editingAnchorMonth, false, '');
                    setEditingAnchorMonth(null);
                  }}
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

      {/* Live Editable Trip Cards + Stable-Key New Trip Card */}
      <section className="notebook-card" aria-labelledby="trips-list-heading">
        <div className="card-header-row">
          <div>
            <h3 id="trips-list-heading">🗺️ Viajes 2027</h3>
            <p className="card-subtitle">
              Edita cualquier viaje directo en su tarjeta o empieza a escribir
              en la tarjeta nueva al final.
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

        <div className="trips-cards-grid">
          {[
            ...visibleTrips.map((t) => ({
              isNew: false as const,
              id: t.id,
              trip: t,
            })),
            {
              isNew: true as const,
              id: newSlot.id,
              slot: newSlot,
            },
          ].map((row) => {
            const isNew = row.isNew;
            const trip = isNew ? null : row.trip;
            const whoVal = isNew
              ? row.slot.travelers
              : (row.trip.travelers ?? 'Los dos');
            const statusVal = isNew
              ? statusFilter === 'all'
                ? row.slot.status
                : statusFilter
              : row.trip.status;
            const monthsVal = isNew ? row.slot.months : row.trip.months;
            const daysVal = isNew ? row.slot.days : row.trip.days;
            const budgetVal = isNew ? row.slot.budgetUsd : row.trip.budgetUsd;
            const typeVal = isNew ? row.slot.type : row.trip.type;

            const toggleMonth = (m: MonthIndex) => {
              const nextM = monthsVal.includes(m)
                ? monthsVal.length > 1
                  ? monthsVal.filter((x) => x !== m)
                  : monthsVal
                : [...monthsVal, m].sort((a, b) => a - b);
              if (isNew) {
                setNewSlot((prev) => ({ ...prev, months: nextM }));
              } else if (trip) {
                updateTrip(trip.id, { months: nextM });
              }
            };

            return (
              <article
                key={row.id}
                className={`trip-card trip-card-live status-border-${statusVal} ${
                  isNew ? 'trip-card-new' : ''
                }`}
                data-testid={isNew ? 'new-trip-card' : undefined}
              >
                <div className="trip-live-head">
                  <input
                    type="text"
                    className="input-paper input-trip-dest"
                    aria-label={
                      isNew
                        ? 'Destino del nuevo viaje'
                        : `Destino ${trip?.destination || ''}`
                    }
                    placeholder={
                      isNew
                        ? '+ Escribe un nuevo destino... (se guarda al escribir)'
                        : 'Destino...'
                    }
                    value={trip ? trip.destination : ''}
                    onChange={(e) => {
                      if (isNew) {
                        if (e.target.value) {
                          promoteSlot({ destination: e.target.value });
                        }
                      } else if (trip) {
                        updateTrip(trip.id, { destination: e.target.value });
                      }
                    }}
                  />
                  {!isNew && trip && (
                    <button
                      type="button"
                      className="btn-icon-soft btn-danger-soft"
                      onClick={() => deleteTrip(trip.id)}
                      title="Eliminar viaje"
                      aria-label={`Eliminar ${trip.destination || 'viaje'}`}
                    >
                      🗑️
                    </button>
                  )}
                </div>

                <div className="trip-live-row-3">
                  <select
                    className={`select-pill-sm person-${whoVal
                      .toLowerCase()
                      .replace(' ', '-')}`}
                    aria-label={isNew ? 'Quién viaja en nuevo viaje' : 'Quién viaja'}
                    value={whoVal}
                    onChange={(e) => {
                      const nextWho = e.target.value as Person;
                      if (isNew) {
                        setNewSlot((prev) => ({ ...prev, travelers: nextWho }));
                      } else if (trip) {
                        updateTrip(trip.id, { travelers: nextWho });
                      }
                    }}
                  >
                    {PEOPLE.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    className="input-paper input-compact"
                    aria-label={isNew ? 'Fechas del nuevo viaje' : 'Fechas'}
                    placeholder="Fechas (ej. 11–15 Feb)"
                    value={trip ? (trip.dateRange ?? '') : ''}
                    onChange={(e) => {
                      if (isNew) {
                        if (e.target.value) {
                          promoteSlot({ dateRange: e.target.value });
                        }
                      } else if (trip) {
                        updateTrip(trip.id, {
                          dateRange: e.target.value || undefined,
                        });
                      }
                    }}
                  />

                  <select
                    className="select-paper input-compact"
                    aria-label={isNew ? 'Tipo del nuevo viaje' : 'Tipo'}
                    value={typeVal}
                    onChange={(e) => {
                      const nextType = e.target.value as TripType;
                      if (isNew) {
                        setNewSlot((prev) => ({ ...prev, type: nextType }));
                      } else if (trip) {
                        updateTrip(trip.id, { type: nextType });
                      }
                    }}
                  >
                    {TRIP_TYPES.map((tt) => (
                      <option key={tt} value={tt}>
                        {tt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="trip-live-metrics">
                  <label className="metric-inline">
                    <span>⏱️ Días</span>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      className="input-paper input-compact"
                      aria-label={isNew ? 'Días del nuevo viaje' : 'Días'}
                      value={daysVal}
                      onChange={(e) => {
                        const nextDays = Math.max(1, Number(e.target.value) || 1);
                        if (isNew) {
                          setNewSlot((prev) => ({ ...prev, days: nextDays }));
                        } else if (trip) {
                          updateTrip(trip.id, { days: nextDays });
                        }
                      }}
                    />
                  </label>

                  <label className="metric-inline">
                    <span>💵 USD</span>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      className="input-paper input-compact"
                      aria-label={
                        isNew
                          ? 'Presupuesto USD del nuevo viaje'
                          : `Presupuesto USD ${trip?.destination || ''}`
                      }
                      placeholder="0"
                      value={budgetVal === 0 ? '' : budgetVal}
                      onChange={(e) => {
                        const nextUsd = Math.max(0, Number(e.target.value) || 0);
                        if (isNew) {
                          setNewSlot((prev) => ({ ...prev, budgetUsd: nextUsd }));
                        } else if (trip) {
                          updateTrip(trip.id, { budgetUsd: nextUsd });
                        }
                      }}
                    />
                  </label>

                  <select
                    className={`status-select status-${statusVal}`}
                    aria-label={
                      isNew
                        ? 'Estado del nuevo viaje'
                        : `Estado de ${trip?.destination || 'viaje'}`
                    }
                    value={statusVal}
                    onChange={(e) => {
                      const nextSt = e.target.value as TripStatus;
                      if (isNew) {
                        setNewSlot((prev) => ({ ...prev, status: nextSt }));
                      } else if (trip) {
                        updateTrip(trip.id, { status: nextSt });
                      }
                    }}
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

                <div className="month-picker-pills compact">
                  {ALL_MONTHS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`month-pick-pill month-pick-xs ${
                        monthsVal.includes(m) ? 'is-selected' : ''
                      }`}
                      onClick={() => toggleMonth(m)}
                      aria-pressed={monthsVal.includes(m)}
                    >
                      {MONTHS_SHORT[m]}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  className="textarea-paper textarea-compact"
                  aria-label={isNew ? 'Notas del nuevo viaje' : 'Notas del viaje'}
                  placeholder="Notas / ideas (vuelos, hotel, fechas clave...)"
                  value={trip ? trip.notes : ''}
                  onChange={(e) => {
                    if (isNew) {
                      if (e.target.value) {
                        promoteSlot({ notes: e.target.value });
                      }
                    } else if (trip) {
                      updateTrip(trip.id, { notes: e.target.value });
                    }
                  }}
                />
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
