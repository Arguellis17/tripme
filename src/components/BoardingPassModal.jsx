import { useCallback, useEffect, useId, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  Plane,
  Sparkles,
  Luggage,
  ArrowRight,
  Scissors,
  Stamp,
  Heart,
  X,
  RotateCcw,
} from 'lucide-react'
import { closeTopLayerDialog } from '../utils/dialogHelpers'
import { playCelebration, playTicketTear } from '../utils/soundEffects'
import {
  hasTornBoardingPass,
  markBoardingPassTorn,
  resetBoardingPassTorn,
} from '../services/tripsService'

/**
 * ✏️ EDITABLE — Dedicatoria del pase de cumpleaños.
 *
 * Cambia `title` y `body` con tus propias palabras. El resto del pase
 * (ruta DEU ➔ MUNDO, metadatos, talón y animación de rasgado) se mantiene igual.
 */
const BIRTHDAY_MESSAGE = {
  title: 'Tu diario para nuestros próximos viajes juntos',
  body: 'Cuando no encuentres tu lugar en el mundo, puedes posar tu mirada en mis ojos, en la de mamá, o en la de Tango. Porque quienes te amamos, proyectamos nuestro gran amor por ti cuando ves tu reflejo en nosotros. Que este sea nuestro lugar seguro, un recordatorio de lo bonito que es vivir la vida en familia juntos los cuatro.',
}

const CONFETTI_COLORS = ['#FB9600', '#8F4A08', '#F6C468', '#FFFCF6', '#FFE9C7']

const TEAR_DURATION_MS = 360

function Barcode() {
  return (
    <svg viewBox="0 0 120 34" className="h-8 w-28 text-cocoa/75" fill="currentColor" aria-hidden="true">
      <rect x="0" y="0" width="3" height="34" />
      <rect x="5" y="0" width="2" height="34" />
      <rect x="10" y="0" width="5" height="34" />
      <rect x="18" y="0" width="2" height="34" />
      <rect x="23" y="0" width="4" height="34" />
      <rect x="30" y="0" width="1.5" height="34" />
      <rect x="34" y="0" width="5" height="34" />
      <rect x="42" y="0" width="2" height="34" />
      <rect x="47" y="0" width="3" height="34" />
      <rect x="53" y="0" width="6" height="34" />
      <rect x="62" y="0" width="2" height="34" />
      <rect x="67" y="0" width="4" height="34" />
      <rect x="74" y="0" width="2" height="34" />
      <rect x="79" y="0" width="5" height="34" />
      <rect x="87" y="0" width="2" height="34" />
      <rect x="92" y="0" width="3" height="34" />
      <rect x="98" y="0" width="6" height="34" />
      <rect x="107" y="0" width="2" height="34" />
      <rect x="112" y="0" width="4" height="34" />
      <rect x="118" y="0" width="2" height="34" />
    </svg>
  )
}

/** Panel de postal/sello que cubre la carta mientras el pase está cerrado. */
function SealedPanel() {
  return (
    <div className="px-5 pt-4 pb-4 sm:px-7 sm:pt-5 sm:pb-5">
      <div className="relative overflow-hidden rounded-2xl border border-sand bg-cream/80 p-5 text-center shadow-xs sm:p-6">
        {/* Solapa del sobre */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-amber-soft/70"
          style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
          aria-hidden="true"
        />

        {/* Estampilla postal */}
        <div
          className="absolute top-4 right-4 flex h-12 w-10 flex-col items-center justify-center rounded-md border-2 border-dashed border-cocoa/30 bg-paper/90 text-cocoa/70"
          aria-hidden="true"
        >
          <Plane className="h-4 w-4" />
          <span className="label-caps mt-0.5 text-[7px]">DEU</span>
        </div>

        <div className="relative">
          <span className="mx-auto flex h-12 w-12 -rotate-6 items-center justify-center rounded-full border-2 border-cocoa/25 bg-amber text-cocoa-deep shadow-soft sm:h-14 sm:w-14">
            <Heart className="h-5 w-5 fill-cocoa-deep/20 sm:h-6 sm:w-6" aria-hidden="true" />
          </span>
          <p className="label-caps mt-3 text-[10px] text-cocoa">Para mi hermana</p>
          <p className="mt-1 text-lg font-bold text-ink sm:text-xl">
            Un pase sellado con cariño
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-ink-soft">
            Rasga el talón de abajo para abrir tu mensaje de cumpleaños.
          </p>
        </div>
      </div>
    </div>
  )
}

/** Línea de corte con semicírculos troquelados y tijeras. */
function TearLine({ phase }) {
  const isOpen = phase === 'open'

  return (
    <div className="relative flex items-center px-4" aria-hidden="true">
      {/* Muescas troqueladas en los bordes */}
      <span className="absolute top-1/2 -left-3.5 h-7 w-7 -translate-y-1/2 rounded-full border border-sand/80 bg-cream shadow-[inset_0_1px_2px_rgba(74,44,18,0.12)]" />
      <span className="absolute top-1/2 -right-3.5 h-7 w-7 -translate-y-1/2 rounded-full border border-sand/80 bg-cream shadow-[inset_0_1px_2px_rgba(74,44,18,0.12)]" />

      <span className="h-px flex-1 border-t-2 border-dashed border-sand" />
      {!isOpen && (
        <>
          <Scissors className="mx-2 h-4 w-4 shrink-0 text-amber-deep" />
          <span className="h-px flex-1 border-t-2 border-dashed border-sand" />
        </>
      )}

      {/* Destello de corte que recorre la línea */}
      {phase === 'tearing' && (
        <span className="cut-line absolute top-[calc(50%-1.5px)] right-4 left-4 z-10 h-[3px] rounded-full bg-gradient-to-r from-transparent via-amber to-transparent shadow-[0_0_14px_rgba(251,150,0,0.9)]" />
      )}
    </div>
  )
}

/** Talón inferior con código de barras: toda la pieza es clicable. */
function TearStub({ phase, onTear }) {
  return (
    <button
      type="button"
      onClick={onTear}
      disabled={phase === 'tearing'}
      aria-label="Rasgar talón y abrir pase"
      className={`group sticky bottom-0 z-10 flex w-full cursor-pointer flex-col gap-2.5 border-t border-sand/60 bg-cream/95 px-5 py-3.5 text-left backdrop-blur-sm transition-colors hover:bg-amber-soft/40 disabled:cursor-wait sm:gap-3 sm:border-t-0 sm:bg-cream/60 sm:px-7 sm:py-4 ${
        phase === 'tearing' ? 'stub-tearing' : ''
      }`}
    >
      <div className="flex items-center gap-3" aria-hidden="true">
        <Barcode />
        <div className="text-[10px] leading-tight text-ink-soft">
          <p className="label-caps text-[9px]">Diary ID</p>
          <p className="font-semibold text-ink">TM-2026-SIS</p>
        </div>
      </div>

      <span className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-amber px-5 py-2.5 text-sm font-semibold text-cocoa-deep shadow-soft transition-colors group-hover:bg-amber-deep group-hover:text-paper">
        <Scissors className="h-4 w-4" aria-hidden="true" />
        Rasgar talón y abrir pase
      </span>

      <span className="text-center text-[11px] text-ink-soft">
        Toca el talón para revelar el mensaje de cumpleaños.
      </span>
    </button>
  )
}

/** Pie del pase ya abierto: CTA principal y opción de volver a sellar. */
function OpenFooter({ onReseal, onBoard }) {
  return (
    <div className="footer-reveal sticky bottom-0 z-10 flex flex-col items-stretch justify-between gap-3 border-t border-sand/60 bg-cream/95 px-5 py-3.5 backdrop-blur-sm sm:flex-row sm:items-center sm:border-t-0 sm:bg-cream/60 sm:px-7 sm:py-5">
      <div className="hidden items-center gap-2.5 sm:flex">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-soft text-cocoa">
          <Stamp className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="text-[10px] leading-tight text-ink-soft">
          <p className="label-caps text-[9px]">Pase abierto</p>
          <p className="font-semibold text-ink">TM-2026-SIS</p>
        </div>
      </div>

      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onReseal}
          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-ink-soft underline decoration-sand decoration-2 underline-offset-4 transition-colors hover:text-cocoa"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Volver a sellar
        </button>

        <button
          type="button"
          onClick={onBoard}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-amber px-6 py-3 text-base font-semibold text-cocoa-deep shadow-soft transition-colors hover:bg-amber-deep hover:text-paper active:scale-[0.99]"
        >
          <span>Subir a bordo</span>
          <ArrowRight className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default function BoardingPassModal({ isOpen, onBoard }) {
  const dialogRef = useRef(null)
  const confettiCanvasRef = useRef(null)
  const scopedConfettiRef = useRef(null)
  const titleId = useId()

  // sealed → tearing → open. Si ya se rasgó antes, se abre desplegado.
  const [phase, setPhase] = useState(() => (hasTornBoardingPass() ? 'open' : 'sealed'))

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isOpen && dialog.open) {
      closeTopLayerDialog(dialog)
    }
  }, [isOpen])

  // Confeti dibujado dentro del <dialog> para que quede por encima del top layer.
  useEffect(() => {
    const canvas = confettiCanvasRef.current
    if (!canvas) return undefined

    const scopedConfetti = confetti.create(canvas, { resize: true })
    scopedConfettiRef.current = scopedConfetti

    return () => {
      scopedConfetti.reset()
      scopedConfettiRef.current = null
    }
  }, [])

  const fireScopedConfetti = useCallback(() => {
    const fire = scopedConfettiRef.current
    if (!fire) return

    const base = { colors: CONFETTI_COLORS, disableForReducedMotion: true }
    fire({ ...base, particleCount: 70, spread: 78, origin: { x: 0.5, y: 0.62 } })
    window.setTimeout(() => {
      fire({
        ...base,
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.25, y: 0.7 },
      })
      fire({
        ...base,
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.75, y: 0.7 },
      })
    }, 180)
  }, [])

  // Al terminar el corte, despliega la carta y celebra.
  useEffect(() => {
    if (phase !== 'tearing') return undefined

    const timer = window.setTimeout(() => {
      setPhase('open')
      fireScopedConfetti()
      playCelebration()
    }, TEAR_DURATION_MS)

    return () => window.clearTimeout(timer)
  }, [phase, fireScopedConfetti])

  const handleTear = () => {
    if (phase !== 'sealed') return

    markBoardingPassTorn()
    playTicketTear()

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReducedMotion) {
      setPhase('open')
      fireScopedConfetti()
      playCelebration()
      return
    }

    setPhase('tearing')
  }

  const handleReseal = () => {
    resetBoardingPassTorn()
    setPhase('sealed')
  }

  const closeDialog = (celebrate) => {
    if (celebrate) {
      confetti({
        particleCount: 90,
        spread: 90,
        origin: { y: 0.62 },
        colors: CONFETTI_COLORS,
        disableForReducedMotion: true,
      })
    }

    closeTopLayerDialog(dialogRef.current, () => {
      onBoard()
    })
  }

  const handleBoard = () => closeDialog(true)
  const handleDismiss = () => closeDialog(false)

  const handleCancel = (event) => {
    event.preventDefault()
    handleDismiss()
  }

  const isSealed = phase !== 'open'
  const isOpenState = phase === 'open'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      className="trip-dialog p-3 sm:p-4"
    >
      <h2 id={titleId} className="sr-only">
        Pase de abordar de cumpleaños
      </h2>

      <article
        className={`${isOpen ? 'ticket-unfold' : ''} relative w-full max-h-[92dvh] min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain rounded-card border border-sand/80 bg-paper shadow-lift sm:max-h-[86dvh]`}
      >
        {/* Warm top ribbon */}
        <div className="warm-ribbon h-1.5 w-full" aria-hidden="true" />

        {/* Boarding pass header: airline, route and passenger data */}
        <header
          className={`${isOpen ? 'shimmer-sweep' : ''} relative overflow-hidden bg-gradient-to-br from-cocoa to-cocoa-deep px-5 py-4 text-paper sm:px-7 sm:py-6`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber text-cocoa-deep shadow-sm">
                <Plane className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="label-caps text-[9px] leading-snug text-paper/70 sm:text-[10px]">
                  TripMe Airways · Pase de abordar
                </p>
                <p className="text-[11px] leading-snug font-semibold text-gold sm:text-xs">
                  VUELO TM-BDAY · PRIORIDAD HERMANA
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="label-caps hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[10px] text-paper sm:inline-flex">
                <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                Regalo de cumpleaños
              </span>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Cerrar pase"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-paper transition-colors hover:bg-white/20"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Route line */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl bg-white/10 px-3 py-3 sm:mt-5 sm:gap-3 sm:px-4">
            <div className="min-w-0 shrink-0">
              <p className="label-caps text-[10px] text-paper/60">Origen</p>
              <p className="text-2xl font-bold tracking-tight sm:text-3xl">DEU</p>
              <p className="text-[11px] leading-snug text-paper/80 sm:text-xs">Alemania</p>
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-center px-1 sm:px-2" aria-hidden="true">
              <div className="flex w-full min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-amber" />
                <span className="h-px min-w-0 flex-1 border-t-2 border-dashed border-paper/35" />
                <Plane className={`h-5 w-5 shrink-0 text-gold ${isOpen ? 'route-plane' : ''}`} />
                <span className="h-px min-w-0 flex-1 border-t-2 border-dashed border-paper/35" />
                <span className="h-2 w-2 shrink-0 rounded-full bg-gold" />
              </div>
              <span className="label-caps mt-1 hidden text-[9px] text-paper/60 sm:block">
                Sin escalas · mil recuerdos
              </span>
            </div>

            <div className="min-w-0 text-right">
              <p className="label-caps text-[10px] text-paper/60">Destino</p>
              <p className="text-2xl font-bold tracking-tight sm:text-3xl">MUNDO</p>
              <p className="text-[11px] leading-snug text-paper/80 sm:text-xs">
                Europa &amp; Colombia
              </p>
            </div>
          </div>

          {/* Passenger metadata */}
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 rounded-2xl bg-white/10 p-3 sm:mt-4 sm:gap-y-2.5 sm:p-3.5 sm:grid-cols-4">
            <div>
              <dt className="label-caps text-[9px] text-paper/60">Pasajera</dt>
              <dd className="mt-0.5 text-sm font-semibold text-paper">Mi Hermana</dd>
            </div>
            <div>
              <dt className="label-caps text-[9px] text-paper/60">Asiento</dt>
              <dd className="mt-0.5 text-sm font-semibold text-paper">1A · Ventana</dd>
            </div>
            <div>
              <dt className="label-caps text-[9px] text-paper/60">Puerta</dt>
              <dd className="mt-0.5 text-sm font-semibold text-paper">AVENTURAS</dd>
            </div>
            <div>
              <dt className="label-caps text-[9px] text-paper/60">Validez</dt>
              <dd className="mt-0.5 text-sm font-semibold text-gold">Para siempre</dd>
            </div>
          </dl>
        </header>

        {/* Carta sellada (se colapsa mientras se rasga) o carta revelada */}
        {isSealed ? (
          <div
            className={`grid transition-all duration-300 ease-out ${
              phase === 'sealed'
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <SealedPanel />
            </div>
          </div>
        ) : (
          <div className="message-reveal">
            <div className="px-5 pt-5 pb-5 sm:px-7 sm:pt-6">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 text-xs font-semibold text-cocoa">
                <Luggage className="h-3.5 w-3.5" aria-hidden="true" />
                ¡Feliz Cumpleaños!
              </div>

              <h1 className="mt-3 text-2xl leading-tight font-bold text-ink sm:text-3xl">
                {BIRTHDAY_MESSAGE.title}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
                {BIRTHDAY_MESSAGE.body}
              </p>

              <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-cocoa">
                <Heart className="h-3.5 w-3.5 fill-amber text-amber" aria-hidden="true" />
                Con Cariño, Juan.
              </p>
            </div>
          </div>
        )}

        {/* Tear line with die-cut notches */}
        <TearLine phase={phase} />

        {/* Bottom stub (closed) or CTA footer (open) */}
        {isOpenState ? (
          <OpenFooter onReseal={handleReseal} onBoard={handleBoard} />
        ) : (
          <TearStub phase={phase} onTear={handleTear} />
        )}
      </article>

      {/* Confetti canvas scoped to the top layer */}
      <canvas
        ref={confettiCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute z-30"
        style={{
          left: '50%',
          top: '50%',
          width: '120vw',
          height: '120vh',
          transform: 'translate(-50%, -50%)',
        }}
      />
    </dialog>
  )
}
