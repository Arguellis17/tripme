import { useMemo, useState } from 'react'
import {
  MapPin,
  Calendar,
  Stamp,
  RotateCcw,
  Plus,
  Pencil,
  Trash2,
  Check,
  Filter,
  PlaneLanding,
  Star,
} from 'lucide-react'
import { DEFAULT_LOCATIONS, TRIP_STATUSES } from '../services/tripsService'

const STATUS_FILTERS = ['Todos', TRIP_STATUSES.PENDING, TRIP_STATUSES.COMPLETED]

function formatStampDate(isoString) {
  if (!isoString) return ''
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
      .format(new Date(isoString))
      .toUpperCase()
  } catch {
    return ''
  }
}

export default function TripBoard({
  trips,
  justStampedId,
  onToggleStatus,
  onCompleteTrip,
  onOpenNewTrip,
  onEditTrip,
  onDeleteTrip,
}) {
  const [statusFilter, setStatusFilter] = useState('Todos')
  const [locationFilter, setLocationFilter] = useState('Todas')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const availableLocations = useMemo(() => {
    const unique = new Set(DEFAULT_LOCATIONS)
    trips.forEach((trip) => {
      if (trip.location) unique.add(trip.location)
    })
    return ['Todas', ...Array.from(unique)]
  }, [trips])

  const counts = useMemo(() => {
    return {
      total: trips.length,
      pending: trips.filter((t) => t.status === TRIP_STATUSES.PENDING).length,
      completed: trips.filter((t) => t.status === TRIP_STATUSES.COMPLETED).length,
    }
  }, [trips])

  const filteredTrips = useMemo(() => {
    return trips.filter((trip) => {
      const matchesStatus = statusFilter === 'Todos' || trip.status === statusFilter
      const matchesLocation =
        locationFilter === 'Todas' || trip.location === locationFilter
      return matchesStatus && matchesLocation
    })
  }, [trips, statusFilter, locationFilter])

  return (
    <section aria-labelledby="board-heading" className="space-y-6">
      {/* Header & Primary CTA */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-caps text-cocoa">Cuaderno de bitácora</p>
          <h2
            id="board-heading"
            className="mt-1.5 text-2xl font-bold text-ink sm:text-3xl"
          >
            Tablero de Notas y Destinos
          </h2>
          <span className="mt-2 block h-1 w-12 rounded-full bg-amber" aria-hidden="true" />
          <p className="mt-2 text-sm text-ink-soft">
            {counts.completed} de {counts.total}{' '}
            {counts.total === 1 ? 'sello estampado' : 'sellos estampados'} en nuestro diario.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewTrip}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-cocoa px-5 py-3 text-sm font-semibold text-paper shadow-soft transition-colors hover:bg-cocoa-deep"
        >
          <Plus className="h-4.5 w-4.5" aria-hidden="true" />
          <span>Nuevo destino</span>
        </button>
      </div>

      {/* Filters bar inside semantic <search> */}
      <search className="rounded-card border border-sand/80 bg-paper p-4 shadow-soft sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          {/* Status Filter */}
          <div className="space-y-2">
            <span className="label-caps inline-flex items-center gap-1.5 text-[10px] text-ink-soft">
              <Filter className="h-3.5 w-3.5 text-amber-deep" aria-hidden="true" />
              Estado
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
              {STATUS_FILTERS.map((status) => {
                const active = statusFilter === status
                const badgeCount =
                  status === 'Todos'
                    ? counts.total
                    : status === TRIP_STATUSES.PENDING
                      ? counts.pending
                      : counts.completed
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(status)}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'border-cocoa bg-cocoa text-paper'
                        : 'border-sand bg-cream/60 text-ink hover:border-cocoa/30 hover:bg-amber-soft/60'
                    }`}
                  >
                    <span>{status}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        active ? 'bg-white/15 text-paper' : 'bg-sand/70 text-ink-soft'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Location Filter */}
          <div className="space-y-2">
            <span className="label-caps inline-flex items-center gap-1.5 text-[10px] text-ink-soft">
              <MapPin className="h-3.5 w-3.5 text-amber-deep" aria-hidden="true" />
              Ubicación
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por ubicación">
              {availableLocations.map((loc) => {
                const active = locationFilter === loc
                return (
                  <button
                    key={loc}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLocationFilter(loc)}
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'border-amber bg-amber text-cocoa-deep'
                        : 'border-sand bg-cream/60 text-ink hover:border-amber/50 hover:bg-amber-soft/60'
                    }`}
                  >
                    <span>{loc}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </search>

      {/* Postcards Grid */}
      {filteredTrips.length === 0 ? (
        <div className="rounded-card border-2 border-dashed border-sand bg-paper/70 px-6 py-12 text-center">
          <PlaneLanding className="mx-auto h-9 w-9 text-ink-soft/60" aria-hidden="true" />
          <h3 className="mt-3 text-xl font-bold text-ink">
            No hay postales con ese filtro
          </h3>
          <p className="mt-1 text-sm text-ink-soft">
            Prueba cambiando los filtros o agrega una nueva idea de viaje.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {(statusFilter !== 'Todos' || locationFilter !== 'Todas') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('Todos')
                  setLocationFilter('Todas')
                }}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-sand bg-cream px-4 py-2 text-sm font-semibold text-ink hover:bg-amber-soft/60"
              >
                Ver todos los destinos
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewTrip}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-amber px-4 py-2 text-sm font-semibold text-cocoa-deep hover:bg-amber-deep hover:text-paper"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Agregar destino
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredTrips.map((trip, index) => {
            const isCompleted = trip.status === TRIP_STATUSES.COMPLETED
            const isNewlyStamped = justStampedId === trip.id
            const isConfirmingDelete = confirmDeleteId === trip.id
            const photoTilt = index % 2 === 0 ? 'rotate-1' : '-rotate-1'
            const hasPhoto = Boolean(trip.photoUrl)

            return (
              <article
                key={trip.id}
                className="group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-card border border-sand/80 bg-paper shadow-soft transition-shadow hover:shadow-lift"
              >
                {/* Top ribbon */}
                <div
                  className={`h-1.5 w-full ${isCompleted ? 'bg-cocoa' : 'warm-ribbon'}`}
                  aria-hidden="true"
                />

                {/* Seal badge when completed */}
                {isCompleted && (
                  <div
                    className={`seal-badge pointer-events-none absolute top-6 right-4 z-10 select-none ${
                      isNewlyStamped ? 'seal-badge-animate' : ''
                    }`}
                    aria-label="Sello: ¡Viaje Cumplido!"
                  >
                    <div className="flex h-20 w-20 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-cocoa/70 bg-amber-soft/95 px-1 text-cocoa shadow-xs ring-2 ring-cocoa/10">
                      <Star className="h-3.5 w-3.5 fill-cocoa text-cocoa" aria-hidden="true" />
                      <p className="label-caps text-[7px] leading-none">Cumplido</p>
                      {trip.completedAt && (
                        <p className="text-[7px] leading-none font-semibold text-cocoa/85">
                          {formatStampDate(trip.completedAt)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-1 flex-col p-5">
                  {/* Location & Status Badges */}
                  <div
                    className={`flex flex-wrap items-center gap-2 ${
                      isCompleted ? 'pr-24' : 'pr-2'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 rounded-full bg-cocoa px-2.5 py-1 text-xs font-medium text-paper">
                      <MapPin className="h-3 w-3 text-gold" aria-hidden="true" />
                      {trip.location}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        isCompleted
                          ? 'bg-cocoa/10 text-cocoa'
                          : 'bg-amber-soft text-cocoa'
                      }`}
                    >
                      {trip.status}
                    </span>
                  </div>

                  {/* Polaroid memory when the trip has a photo */}
                  {isCompleted && hasPhoto && (
                    <figure
                      className={`mt-4 ${photoTilt} rounded-[4px] bg-[#FFFDF8] p-2.5 pb-7 shadow-lift ring-1 ring-sand/70 transition-transform duration-300 group-hover:rotate-0`}
                    >
                      <img
                        src={trip.photoUrl}
                        alt={`Recuerdo de ${trip.title}`}
                        loading="lazy"
                        className="h-44 w-full rounded-[2px] object-cover"
                      />
                      <figcaption className="mt-2 line-clamp-2 px-1 text-center text-[11px] leading-snug text-ink-soft italic">
                        {trip.photoNote || formatStampDate(trip.completedAt) || 'TripMe'}
                      </figcaption>
                    </figure>
                  )}

                  {/* Title */}
                  <h3
                    className={`mt-3.5 text-xl leading-snug font-bold text-ink break-words ${
                      isCompleted && !hasPhoto ? 'pr-24' : ''
                    }`}
                  >
                    {trip.title}
                  </h3>

                  {/* Best Season */}
                  {trip.bestSeason && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                      <Calendar className="h-3.5 w-3.5 text-amber-deep" aria-hidden="true" />
                      Época ideal: <span className="text-ink">{trip.bestSeason}</span>
                    </p>
                  )}

                  {/* Notes */}
                  <p className="mt-3 flex-1 rounded-2xl bg-cream-deep/50 p-3.5 text-sm leading-relaxed text-ink-soft break-words">
                    {trip.notes}
                  </p>

                  {/* Memory note when there is no photo */}
                  {isCompleted && !hasPhoto && trip.photoNote && (
                    <p className="mt-3 rounded-2xl border border-dashed border-sand bg-cream/60 p-3.5 text-sm leading-relaxed text-ink-soft italic">
                      “{trip.photoNote}”
                    </p>
                  )}
                </div>

                {/* Card Footer Actions */}
                <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-sand/70 bg-cream/40 px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      isCompleted ? onToggleStatus(trip.id) : onCompleteTrip(trip)
                    }
                    className={`inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                      isCompleted
                        ? 'border border-sand bg-paper text-ink-soft hover:border-cocoa/30 hover:text-cocoa'
                        : 'bg-cocoa text-paper hover:bg-cocoa-deep'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Volver a pendiente</span>
                      </>
                    ) : (
                      <>
                        <Stamp className="h-4 w-4 text-gold" aria-hidden="true" />
                        <span>¡Viaje Cumplido!</span>
                      </>
                    )}
                  </button>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTrip(trip.id)
                          setConfirmDeleteId(null)
                        }}
                        aria-label={`Confirmar eliminar ${trip.title}`}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Borrar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-sand bg-paper px-2.5 py-2 text-xs font-semibold text-ink hover:bg-amber-soft/60"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditTrip(trip)}
                        aria-label={`Editar ${trip.title}`}
                        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-amber-soft hover:text-cocoa"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(trip.id)}
                        aria-label={`Eliminar ${trip.title}`}
                        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </footer>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
