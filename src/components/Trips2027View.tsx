import { useEffect, useState } from 'react';
import {
  ALL_MONTHS,
  displayPerson,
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
import { AutoTextarea } from './AutoTextarea';

interface Trips2027ViewProps {
  trips: TripItem[];
  monthAnchors: Record<MonthIndex, MonthAnchor>;
  coupleNames?: [string, string];
  isEditMode: boolean;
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
  coupleNames,
  isEditMode,
  onTripsChange,
  onAnchorsChange,
}: Trips2027ViewProps) {
  const [statusFilter, setStatusFilter] = useState<TripStatus | 'all'>('all');
  const [travelerFilter, setTravelerFilter] = useState<Person | 'all'>('all');
  const [editingAnchorMonth, setEditingAnchorMonth] =
    useState<MonthIndex | null>(null);
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [highlightedTripId, setHighlightedTripId] = useState<string | null>(
    null
  );

  const [newSlot, setNewSlot] = useState<TripSlot>(() => ({
    id: generateId('trip'),
    months: [3],
    travelers: 'Los dos',
    days: 4,
    type: 'Escapada finde',
    budgetUsd: 0,
    status: 'evaluacion',
  }));

  useEffect(() => {
    if (isEditMode) {
      setEditingTripId(null);
    }
  }, [isEditMode]);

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

  const handleQuickAddTrip = () => {
    const id = generateId('trip');
    const created: TripItem = {
      id,
      destination: '',
      months: [3],
      dateRange: '',
      travelers: travelerFilter === 'all' ? 'Los dos' : travelerFilter,
      days: 4,
      type: 'Escapada finde',
      budgetUsd: 0,
      status: statusFilter === 'all' ? 'evaluacion' : statusFilter,
      notes: '',
      isSample: false,
      updatedAt: Date.now(),
    };
    onTripsChange([...trips, created]);
    setEditingTripId(id);
  };

  const deleteTrip = (id: string) => {
    onTripsChange(trips.filter((t) => t.id !== id));
    if (editingTripId === id) {
      setEditingTripId(null);
    }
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

  const focusTripCard = (tripId: string) => {
    setStatusFilter('all');
    setTravelerFilter('all');
    setHighlightedTripId(tripId);
    window.setTimeout(() => {
      const el = document.getElementById(`trip-card-${tripId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    window.setTimeout(() => {
      setHighlightedTripId((curr) => (curr === tripId ? null : curr));
    }, 2200);
  };

  const visibleTrips = [...trips]
    .filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter))
    .filter((t) =>
      travelerFilter === 'all'
        ? true
        : (t.travelers ?? 'Los dos') === travelerFilter
    )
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
          {isEditMode
            ? 'Ajusta fechas, destinos y presupuesto estimado del 2027.'
            : 'Escapadas, visitas familiares y viajes soñados en un solo mapa anual.'}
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
            Los dos: {bothTripsCount} · {displayPerson('Anita', coupleNames)}:{' '}
            {anitaTripsCount} · {displayPerson('Gonza', coupleNames)}:{' '}
            {gonzaTripsCount}
          </strong>
          <span className="summary-hint">
            🌠 {dreamTrips.length}{' '}
            {dreamTrips.length === 1 ? 'idea' : 'ideas'} en lista de sueños
          </span>
        </div>
      </section>

      {/* Visual 12-Month 2027 Timeline (Spacious 4x3 Grid) */}
      <section className="notebook-card" aria-labelledby="year-timeline-heading">
        <div className="card-header-row">
          <div>
            <h3 id="year-timeline-heading">📅 Calendario 2027 (Enero → Diciembre)</h3>
            <p className="card-subtitle">
              Fechas especiales, feriados y viajes mes a mes. Toca cualquier viaje para ir a su detalle o ★ para marcar una fecha clave.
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
                  <span className="month-name">{MONTHS_FULL[m]}</span>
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
                  <div className="month-anchor-badge">
                    ★ {anchor.label || 'Fecha clave'}
                  </div>
                )}

                {isOverloaded && (
                  <div className="month-overload-tag">⚠️ Mes movido</div>
                )}

                <div className="month-trips-stack">
                  {monthTrips.length === 0 ? (
                    <span className="month-empty">Mes libre</span>
                  ) : (
                    monthTrips.map((t) => {
                      const subMeta = [
                        t.dateRange?.trim(),
                        displayPerson(t.travelers ?? 'Los dos', coupleNames),
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      return (
                        <button
                          key={t.id}
                          type="button"
                          className={`month-trip-chip status-${t.status}`}
                          onClick={() => focusTripCard(t.id)}
                          title={`Ver detalle de ${t.destination}`}
                        >
                          <span>{t.destination || 'Nuevo viaje'}</span>
                          {subMeta && (
                            <span className="month-trip-sub">{subMeta}</span>
                          )}
                        </button>
                      );
                    })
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

      {/* Boutique Itinerary Trip Cards */}
      <section className="notebook-card" aria-labelledby="trips-list-heading">
        <div className="card-header-row">
          <div>
            <h3 id="trips-list-heading">🗺️ Itinerario de Viajes 2027</h3>
            <p className="card-subtitle">
              {isEditMode
                ? 'Edita cualquier viaje o empieza a escribir en la tarjeta nueva al final.'
                : 'Filtra por estado o viajero para revisar cada ruta del año.'}
            </p>
          </div>
          {!isEditMode && (
            <button
              type="button"
              className="btn-ghost-dark btn-sm"
              onClick={handleQuickAddTrip}
            >
              + Nuevo viaje
            </button>
          )}
        </div>

        <div className="paper-filter-row">
          <div className="filter-pills-compact" role="group" aria-label="Filtrar por estado">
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
              ✅ Confirmados ({confirmedTrips.length})
            </button>
            <button
              type="button"
              className={`filter-pill-sm ${statusFilter === 'evaluacion' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('evaluacion')}
            >
              🤔 En eval. ({evalTrips.length})
            </button>
            <button
              type="button"
              className={`filter-pill-sm ${statusFilter === 'suenos' ? 'is-active' : ''}`}
              onClick={() => setStatusFilter('suenos')}
            >
              🌠 Sueños ({dreamTrips.length})
            </button>
          </div>

          <div className="filter-pills-compact" role="group" aria-label="Filtrar por viajero">
            <button
              type="button"
              className={`filter-pill-sm ${travelerFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setTravelerFilter('all')}
            >
              👥 Todos
            </button>
            {(['Los dos', 'Anita', 'Gonza'] as Person[]).map((p) => (
              <button
                key={p}
                type="button"
                className={`filter-pill-sm ${travelerFilter === p ? 'is-active' : ''}`}
                onClick={() => setTravelerFilter(p)}
              >
                {displayPerson(p, coupleNames)}
              </button>
            ))}
          </div>
        </div>

        {visibleTrips.length === 0 && !isEditMode ? (
          <div className="empty-notebook">
            No hay viajes que coincidan con este filtro.
          </div>
        ) : (
          <div className="trips-cards-grid">
            {[
              ...visibleTrips.map((t) => ({
                isNew: false as const,
                id: t.id,
                trip: t,
              })),
              ...(isEditMode
                ? [
                    {
                      isNew: true as const,
                      id: newSlot.id,
                      slot: newSlot,
                    },
                  ]
                : []),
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
              const budgetVal = isNew
                ? row.slot.budgetUsd
                : row.trip.budgetUsd;
              const typeVal = isNew ? row.slot.type : row.trip.type;

              const isCardEditing =
                isEditMode || Boolean(trip && editingTripId === trip.id);

              if (!isCardEditing && trip) {
                return (
                  <article
                    key={trip.id}
                    id={`trip-card-${trip.id}`}
                    className={`trip-itinerary-card status-border-${statusVal} ${
                      highlightedTripId === trip.id ? 'is-highlighted' : ''
                    }`}
                  >
                    <div className="trip-itinerary-head">
                      <h4 className="trip-dest-heading">
                        {trip.destination.trim() || 'Destino por definir'}
                      </h4>
                      <div className="trip-head-right">
                        <span
                          className={`status-badge-read status-${statusVal}`}
                        >
                          {TRIP_STATUS_META[statusVal].label}
                        </span>
                        <button
                          type="button"
                          className="btn-quick-edit"
                          onClick={() => setEditingTripId(trip.id)}
                          aria-label={`Editar viaje ${trip.destination}`}
                          title="Editar viaje"
                        >
                          ✏️
                        </button>
                      </div>
                    </div>

                    <div className="trip-facts-row">
                      <span
                        className={`person-pill person-${whoVal
                          .toLowerCase()
                          .replace(' ', '-')}`}
                      >
                        {displayPerson(whoVal, coupleNames)}
                      </span>
                      <span className="trip-fact-chip">
                        📅{' '}
                        {trip.dateRange?.trim()
                          ? trip.dateRange
                          : formatMonthsList(trip.months)}
                      </span>
                      <span className="trip-fact-chip">
                        ⏱️ {trip.days} {trip.days === 1 ? 'día' : 'días'}
                      </span>
                      <span className="trip-fact-chip is-budget">
                        💵{' '}
                        {budgetVal > 0
                          ? `$${Number(budgetVal).toLocaleString('en-US')} USD`
                          : 'Monto por definir'}
                      </span>
                      <span className="type-pill">{typeVal}</span>
                    </div>

                    {trip.notes.trim() && (
                      <p className="trip-notes-read pretty-copy">
                        {trip.notes}
                      </p>
                    )}
                  </article>
                );
              }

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
                  id={trip ? `trip-card-${trip.id}` : undefined}
                  className={`trip-card trip-card-live status-border-${statusVal} ${
                    isNew ? 'trip-card-new' : ''
                  }`}
                  data-testid={isNew ? 'new-trip-card' : undefined}
                >
                  <div className="trip-live-head">
                    <AutoTextarea
                      rows={1}
                      className="is-serif-field"
                      autoFocus={!isNew && !trip?.destination}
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
                      <div className="inline-btn-group">
                        <button
                          type="button"
                          className="btn-icon-soft btn-danger-soft"
                          onClick={() => deleteTrip(trip.id)}
                          title="Eliminar viaje"
                          aria-label={`Eliminar ${trip.destination || 'viaje'}`}
                        >
                          🗑️
                        </button>
                        {!isEditMode && (
                          <button
                            type="button"
                            className="btn-done-inline"
                            onClick={() => setEditingTripId(null)}
                          >
                            ✓ Listo
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="trip-live-row-3">
                    <select
                      className={`select-pill-sm person-${whoVal
                        .toLowerCase()
                        .replace(' ', '-')}`}
                      aria-label={
                        isNew ? 'Quién viaja en nuevo viaje' : 'Quién viaja'
                      }
                      value={whoVal}
                      onChange={(e) => {
                        const nextWho = e.target.value as Person;
                        if (isNew) {
                          setNewSlot((prev) => ({
                            ...prev,
                            travelers: nextWho,
                          }));
                        } else if (trip) {
                          updateTrip(trip.id, { travelers: nextWho });
                        }
                      }}
                    >
                      {PEOPLE.map((p) => (
                        <option key={p} value={p}>
                          {displayPerson(p, coupleNames)}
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
                          const nextDays = Math.max(
                            1,
                            Number(e.target.value) || 1
                          );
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
                          const nextUsd = Math.max(
                            0,
                            Number(e.target.value) || 0
                          );
                          if (isNew) {
                            setNewSlot((prev) => ({
                              ...prev,
                              budgetUsd: nextUsd,
                            }));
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

                  <AutoTextarea
                    rows={2}
                    aria-label={
                      isNew ? 'Notas del nuevo viaje' : 'Notas del viaje'
                    }
                    placeholder="Notas / ideas (vuelos, hotel, PTO, fechas clave...)"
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
        )}
      </section>
    </div>
  );
}
