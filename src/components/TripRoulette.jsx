import { useEffect, useMemo, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  Compass,
  MapPin,
  Calendar,
  Sparkles,
  Stamp,
  RotateCw,
  Plus,
} from 'lucide-react'
import { playCelebration, playWheelTick } from '../utils/soundEffects'

const SLICE_COLORS = [
  { bg: '#8F4A08', text: '#FFF7EC' },
  { bg: '#FB9600', text: '#3F260C' },
  { bg: '#FFE9C7', text: '#8F4A08' },
  { bg: '#6E3804', text: '#FFF7EC' },
  { bg: '#F6C468', text: '#4A2C12' },
  { bg: '#FFFCF6', text: '#8F4A08' },
]

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function describeSlicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    'Z',
  ].join(' ')
}

function truncateLabel(text, maxLength = 17) {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength - 1).trimEnd()}…`
}

export default function TripRoulette({
  pendingTrips,
  onStampWinner,
  onOpenNewTrip,
}) {
  const [rotation, setRotation] = useState(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [winner, setWinner] = useState(null)
  const [tickBounce, setTickBounce] = useState(0)

  const rotationRef = useRef(0)
  const rafRef = useRef(null)

  // Limpiar animación si el componente se desmonta
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  // Si el plan ganador ya no está en pendientes (ej. fue marcado como Cumplido o eliminado),
  // mantenemos el estado sincronizado sin romper la vista.
  const activeWinner = useMemo(() => {
    if (!winner) return null
    return pendingTrips.find((t) => t.id === winner.id) ?? winner
  }, [winner, pendingTrips])

  const count = pendingTrips.length
  const sliceAngle = count > 0 ? 360 / count : 360

  const firePassportConfetti = () => {
    const colors = ['#FB9600', '#8F4A08', '#F6C468', '#FFFCF6', '#FFE9C7']
    confetti({
      particleCount: 75,
      spread: 68,
      origin: { y: 0.56 },
      colors,
      disableForReducedMotion: true,
    })
    setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.12, y: 0.65 },
        colors,
        disableForReducedMotion: true,
      })
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.88, y: 0.65 },
        colors,
        disableForReducedMotion: true,
      })
    }, 180)
  }

  const handleSpin = () => {
    if (isSpinning || count === 0) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const chosenIndex = Math.floor(Math.random() * count)
    const chosenTrip = pendingTrips[chosenIndex]

    if (prefersReducedMotion) {
      const targetAngle = chosenIndex * sliceAngle + sliceAngle / 2
      const finalRot = 360 - targetAngle
      rotationRef.current = finalRot
      setRotation(finalRot)
      setWinner(chosenTrip)
      firePassportConfetti()
      playCelebration()
      return
    }

    setIsSpinning(true)
    setWinner(null)

    const startRot = rotationRef.current
    // Aterrizar en una zona cómoda dentro del gajo (evita bordes ambiguos)
    const interiorOffset = (0.22 + Math.random() * 0.56) * sliceAngle
    const targetSliceAngle = chosenIndex * sliceAngle + interiorOffset
    const desiredMod = (360 - targetSliceAngle + 360) % 360
    const currentMod = ((startRot % 360) + 360) % 360
    const deltaMod = (desiredMod - currentMod + 360) % 360
    const extraSpins = 5 + Math.floor(Math.random() * 2) // 5-6 vueltas completas
    const totalDelta = extraSpins * 360 + deltaMod

    const duration = 4200
    const startTime = performance.now()
    let lastSliceBoundary = Math.floor(startRot / sliceAngle)

    const animate = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Desaceleración física suave (easeOutQuint-ish)
      const eased = 1 - Math.pow(1 - progress, 4.4)
      const currentRot = startRot + totalDelta * eased

      rotationRef.current = currentRot
      setRotation(currentRot)

      // Pequeño rebote del puntero al cruzar cada división
      const currentBoundary = Math.floor(currentRot / sliceAngle)
      if (currentBoundary !== lastSliceBoundary && progress < 0.96) {
        lastSliceBoundary = currentBoundary
        playWheelTick()
        setTickBounce(-14)
        setTimeout(() => setTickBounce(0), 65)
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate)
      } else {
        setIsSpinning(false)
        setTickBounce(0)
        setWinner(chosenTrip)
        firePassportConfetti()
        playCelebration()
      }
    }

    rafRef.current = requestAnimationFrame(animate)
  }

  return (
    <section
      aria-labelledby="roulette-heading"
      className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8"
    >
      {/* Wheel column */}
      <div className="min-w-0 rounded-card border border-sand/80 bg-paper p-5 shadow-soft sm:p-7 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="label-caps text-cocoa">Destino al azar</p>
            <h2
              id="roulette-heading"
              className="mt-1.5 text-2xl font-bold text-ink sm:text-3xl"
            >
              La Ruleta TripMe
            </h2>
            <span className="mt-2 block h-1 w-12 rounded-full bg-amber" aria-hidden="true" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1.5 text-xs font-semibold text-cocoa">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            {count} {count === 1 ? 'plan pendiente' : 'planes pendientes'}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Toma automáticamente todos tus planes en estado <strong className="font-semibold text-ink">Pendiente</strong>. Gira y deja
          que el diario decida la próxima escapada.
        </p>

        {count === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-card border-2 border-dashed border-sand bg-cream/60 px-6 py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-soft text-cocoa">
              <Compass className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-ink">
              ¡Todos los viajes cumplidos o sin pendientes!
            </h3>
            <p className="mt-1.5 max-w-sm text-sm text-ink-soft">
              Agrega un nuevo destino al tablero para volver a girar la ruleta de aventuras.
            </p>
            <button
              type="button"
              onClick={onOpenNewTrip}
              className="mt-5 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-amber px-5 py-3 text-sm font-semibold text-cocoa-deep shadow-soft transition-colors hover:bg-amber-deep hover:text-paper"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Agregar nuevo destino
            </button>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center">
            {/* SVG Wheel Stage */}
            <div className="relative mx-auto flex w-full max-w-[320px] items-center justify-center sm:max-w-[360px] lg:max-w-[400px]">
              {/* Top Pointer Pin */}
              <div
                className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2"
                aria-hidden="true"
                style={{
                  transform: `rotate(${tickBounce}deg)`,
                  transformOrigin: '50% 8px',
                  transition: 'transform 70ms ease-out',
                }}
              >
                <svg width="36" height="44" viewBox="0 0 36 44" className="drop-shadow-md">
                  <path
                    d="M18 42C18 42 4 24.5 4 14.5C4 6.5 10.3 1 18 1C25.7 1 32 6.5 32 14.5C32 24.5 18 42 18 42Z"
                    fill="#8F4A08"
                    stroke="#FFFCF6"
                    strokeWidth="2.5"
                  />
                  <circle cx="18" cy="14" r="5" fill="#FB9600" />
                </svg>
              </div>

              <svg
                viewBox="0 0 360 360"
                className="block aspect-square h-auto w-full select-none drop-shadow-lg"
                role="img"
                aria-label={`Ruleta TripMe con ${count} destinos pendientes`}
              >
                {/* Outer warm rim */}
                <circle
                  cx="180"
                  cy="180"
                  r="172"
                  fill="#8F4A08"
                  stroke="#E9DCC7"
                  strokeWidth="4"
                />
                <circle
                  cx="180"
                  cy="180"
                  r="164"
                  fill="none"
                  stroke="#F6C468"
                  strokeWidth="1.5"
                  strokeDasharray="4 5"
                  opacity="0.8"
                />

                {/* Rotating Wheel Group */}
                <g transform={`rotate(${rotation} 180 180)`}>
                  {count === 1 ? (
                    <g>
                      <circle cx="180" cy="180" r="156" fill={SLICE_COLORS[1].bg} />
                      <text
                        x="180"
                        y="108"
                        textAnchor="middle"
                        fill={SLICE_COLORS[1].text}
                        className="font-sans text-[13px] font-bold"
                      >
                        {truncateLabel(pendingTrips[0].title, 22)}
                      </text>
                    </g>
                  ) : (
                    pendingTrips.map((trip, idx) => {
                      const startAngle = idx * sliceAngle
                      const endAngle = (idx + 1) * sliceAngle
                      const midAngle = startAngle + sliceAngle / 2
                      const palette = SLICE_COLORS[idx % SLICE_COLORS.length]
                      const path = describeSlicePath(180, 180, 156, startAngle, endAngle)

                      // Posición radial para el texto de cada gajo
                      const labelRadius = count <= 4 ? 95 : 102
                      const labelPos = polarToCartesian(180, 180, labelRadius, midAngle)
                      // Mantener el texto legible: invertimos los gajos de la mitad izquierda
                      const flip = midAngle > 180
                      const textRot = midAngle - 90 + (flip ? 180 : 0)

                      return (
                        <g key={trip.id}>
                          <path
                            d={path}
                            fill={palette.bg}
                            stroke="#FFFCF6"
                            strokeWidth="2"
                          />
                          <text
                            x={labelPos.x}
                            y={labelPos.y}
                            fill={palette.text}
                            fontSize={count > 8 ? '10' : '11.5'}
                            fontWeight="700"
                            textAnchor="middle"
                            dominantBaseline="central"
                            transform={`rotate(${textRot} ${labelPos.x} ${labelPos.y})`}
                            style={{ fontFamily: 'var(--font-sans)' }}
                          >
                            {truncateLabel(trip.title, count > 7 ? 13 : 16)}
                          </text>
                        </g>
                      )
                    })
                  )}

                  {/* Decorative rim pegs */}
                  {pendingTrips.map((trip, idx) => {
                    const pegPos = polarToCartesian(180, 180, 160, idx * sliceAngle)
                    return (
                      <circle
                        key={`peg-${trip.id}`}
                        cx={pegPos.x}
                        cy={pegPos.y}
                        r="3"
                        fill="#FFFCF6"
                      />
                    )
                  })}
                </g>

                {/* Center hub */}
                <circle
                  cx="180"
                  cy="180"
                  r="34"
                  fill="#FFFCF6"
                  stroke="#8F4A08"
                  strokeWidth="4"
                />
                <circle cx="180" cy="180" r="26" fill="#FB9600" />
                <path d="M180 165 L185 180 L180 195 L175 180 Z" fill="#FFFCF6" />
                <circle cx="180" cy="180" r="4" fill="#8F4A08" />
              </svg>
            </div>

            {/* Spin CTA */}
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning}
              className="mt-6 inline-flex min-h-12 w-full max-w-xs cursor-pointer items-center justify-center gap-2.5 rounded-full bg-amber px-6 py-3.5 text-base font-semibold text-cocoa-deep shadow-soft transition-all hover:bg-amber-deep hover:text-paper disabled:cursor-not-allowed disabled:opacity-65"
            >
              <RotateCw
                className={`h-5 w-5 ${isSpinning ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSpinning ? 'Buscando destino…' : '¡Girar la Ruleta!'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Winner Postcard Column */}
      <div className="min-w-0 lg:col-span-5">
        <div
          aria-live="polite"
          className="relative overflow-hidden rounded-card border border-sand/80 bg-paper shadow-soft"
        >
          <div className="warm-ribbon h-1.5 w-full" aria-hidden="true" />

          {activeWinner ? (
            <div className="p-5 sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <span className="label-caps inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1.5 text-cocoa">
                  <Sparkles className="h-3.5 w-3.5 text-amber-deep" aria-hidden="true" />
                  Postal ganadora
                </span>

                {/* Decorative postage stamp */}
                <div
                  className="flex h-14 w-12 flex-col items-center justify-center rounded-lg border-2 border-dashed border-cocoa/30 bg-cream p-1 text-center"
                  aria-hidden="true"
                >
                  <MapPin className="h-4 w-4 text-amber-deep" />
                  <span className="label-caps mt-0.5 text-[8px] text-cocoa">TRIPME</span>
                </div>
              </div>

              <h3 className="mt-4 text-2xl leading-snug font-bold text-ink break-words">
                {activeWinner.title}
              </h3>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cocoa px-3 py-1 text-xs font-medium text-paper">
                  <MapPin className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  {activeWinner.location}
                </span>
                {activeWinner.bestSeason && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-cream px-3 py-1 text-xs font-medium text-ink">
                    <Calendar className="h-3.5 w-3.5 text-amber-deep" aria-hidden="true" />
                    {activeWinner.bestSeason}
                  </span>
                )}
              </div>

              <div className="mt-5 rounded-2xl bg-cream-deep/60 p-4">
                <p className="label-caps text-[10px] text-ink-soft">
                  Notas e ideas para el viaje
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink break-words">
                  {activeWinner.notes || '¡Maletas listas para improvisar la ruta!'}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {activeWinner.status === 'Pendiente' ? (
                  <button
                    type="button"
                    onClick={() => onStampWinner(activeWinner.id)}
                    className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-cocoa px-4 py-3 text-sm font-semibold text-paper shadow-soft transition-colors hover:bg-cocoa-deep"
                  >
                    <Stamp className="h-4 w-4 text-gold" aria-hidden="true" />
                    Estampar ¡Viaje Cumplido!
                  </button>
                ) : (
                  <span className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-amber-soft px-4 py-3 text-sm font-semibold text-cocoa">
                    <Stamp className="h-4 w-4" aria-hidden="true" />
                    ¡Sello estampado en el diario!
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 text-center sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-soft text-cocoa">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-xl font-bold text-ink">
                Tu próxima postal aparecerá aquí
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Cuando la ruleta se detenga, lanzaremos confeti y verás todas las notas, comidas y
                época ideal del destino elegido.
              </p>

              <div className="mt-6 rounded-2xl border border-dashed border-sand bg-cream/60 p-4 text-left">
                <p className="label-caps text-[10px] text-ink-soft">
                  En el bombo ahora mismo
                </p>
                {count > 0 ? (
                  <ul className="mt-2 space-y-1.5 text-sm text-ink">
                    {pendingTrips.slice(0, 4).map((trip) => (
                      <li key={trip.id} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
                        <span className="truncate font-medium">{trip.title}</span>
                        <span className="ml-auto shrink-0 text-[11px] text-ink-soft">
                          {trip.location}
                        </span>
                      </li>
                    ))}
                    {count > 4 && (
                      <li className="pt-1 text-xs text-ink-soft">
                        + {count - 4} destinos más listos para girar
                      </li>
                    )}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-sm text-ink-soft">
                    No hay destinos pendientes por ahora.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
