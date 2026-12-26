import { useCallback, useEffect, useMemo, useState } from 'react'
import confetti from 'canvas-confetti'
import {
  Compass,
  LogOut,
  Luggage,
  Map,
  Plus,
  Ticket,
  Stamp,
  ArrowRight,
  Volume2,
  VolumeX,
} from 'lucide-react'
import BoardingPassModal from './components/BoardingPassModal'
import TripRoulette from './components/TripRoulette'
import TripBoard from './components/TripBoard'
import TripFormModal from './components/TripFormModal'
import TripMemoryModal from './components/TripMemoryModal'
import AuthGate from './components/AuthGate'
import {
  TRIP_STATUSES,
  completeTrip,
  createTrip,
  deleteTrip,
  getTrips,
  hasSeenBoardingPass,
  markBoardingPassSeen,
  subscribeToTrips,
  toggleTripStatus,
  updateTrip,
} from './services/tripsService'
import {
  isSoundMuted,
  playStamp,
  toggleSoundMuted,
  unlockAudio,
} from './utils/soundEffects'
import { getSession, isAuthEnabled, onAuthChange, signOut } from './services/authService'

function BalloonMark({ className = '' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path
        d="M24 3c8.8 0 16 6.7 16 15 0 7.8-6.6 14.6-12.2 19L24 40l-3.8-3C14.6 32.6 8 25.8 8 18 8 9.7 15.2 3 24 3Z"
        fill="currentColor"
      />
      <path
        d="M17 9.5c-2.6 3.4-4.2 7.5-4.2 11.8 0 4.9 2 9.5 5.4 13.2"
        stroke="#8F4A08"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity=".18"
      />
      <path
        d="M20.5 39.5 22 43M27.5 39.5 26 43"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="20" y="43" width="8" height="5.5" rx="1.5" fill="currentColor" />
    </svg>
  )
}

function Balloon({ x, y, scale = 1, body = '#FB9600', stripe = '#FFF7EC', basket = '#8F4A08' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M0 -54C30 -54 54 -32 54 -5 54 20 41 43 22 59L0 70l-22-11C-41 43-54 20-54 -5-54 -32-30 -54 0 -54Z"
        fill={body}
      />
      <path
        d="M-27 -45c-8.5 12-13 26-13 41 0 18 7.5 34.5 20 47.5"
        stroke={stripe}
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
        opacity=".55"
      />
      <path
        d="M27 -45c8.5 12 13 26 13 41 0 18-7.5 34.5-20 47.5"
        stroke={stripe}
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
        opacity=".3"
      />
      <ellipse cx="0" cy="-10" rx="10" ry="17" fill={stripe} opacity=".22" />
      <path
        d="M-22 58 -12 82M22 58 12 82"
        stroke={basket}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity=".85"
      />
      <rect x="-14" y="81" width="28" height="18" rx="4.5" fill={basket} />
      <rect x="-14" y="85.5" width="28" height="4" fill="#FFF7EC" opacity=".3" />
    </g>
  )
}

function HeroIllustration() {
  return (
    <svg viewBox="0 0 380 470" className="h-full w-full" aria-hidden="true">
      <circle cx="235" cy="150" r="126" fill="#F6C468" opacity=".35" />
      <circle
        cx="235"
        cy="150"
        r="126"
        fill="none"
        stroke="#FB9600"
        strokeOpacity=".3"
        strokeWidth="2"
        strokeDasharray="5 10"
      />
      <circle cx="235" cy="150" r="96" fill="#FFFCF6" opacity=".5" />

      <g className="animate-float" style={{ animationDelay: '-3s' }}>
        <Balloon x={120} y={150} scale={0.62} body="#8F4A08" stripe="#F6C468" basket="#6E3804" />
      </g>
      <g className="animate-float" style={{ animationDelay: '-5.5s' }}>
        <Balloon x={300} y={120} scale={0.48} body="#F6C468" stripe="#FFFCF6" basket="#8F4A08" />
      </g>
      <g className="animate-float">
        <Balloon x={235} y={210} scale={1.28} body="#FB9600" stripe="#FFFCF6" basket="#8F4A08" />
      </g>

      <g fill="#FFFCF6" opacity=".9">
        <ellipse cx="90" cy="372" rx="52" ry="20" />
        <ellipse cx="130" cy="364" rx="40" ry="24" />
        <ellipse cx="290" cy="392" rx="60" ry="22" />
        <ellipse cx="250" cy="382" rx="42" ry="26" />
      </g>
      <path
        d="M0 470c38-34 74-34 112-6 32-30 66-32 100-8 34-28 74-28 108 2 22-16 42-20 60-12v24H0Z"
        fill="#EFE5D4"
      />
      <path
        d="M0 470c46-24 86-22 124 4 34-24 70-24 104-2 30-22 66-22 100 2 18-10 36-12 52-6v22H0Z"
        fill="#F6C468"
        opacity=".5"
      />
    </svg>
  )
}

function applyRealtimeInsert(trips, incoming) {
  if (!incoming?.id || trips.some((trip) => trip.id === incoming.id)) return trips
  return [incoming, ...trips]
}

function applyRealtimeUpdate(trips, incoming) {
  if (!incoming?.id) return trips
  if (!trips.some((trip) => trip.id === incoming.id)) {
    return [incoming, ...trips].sort((a, b) =>
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    )
  }
  return trips.map((trip) => (trip.id === incoming.id ? incoming : trip))
}

export default function App() {
  const [trips, setTrips] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [showBoardingPass, setShowBoardingPass] = useState(() => !hasSeenBoardingPass())
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingTrip, setEditingTrip] = useState(null)
  const [justStampedId, setJustStampedId] = useState(null)
  const [memoryTrip, setMemoryTrip] = useState(null)
  const [soundMuted, setSoundMuted] = useState(() => isSoundMuted())
  const [session, setSession] = useState(null)
  const [authReady, setAuthReady] = useState(() => !isAuthEnabled())
  const [dataError, setDataError] = useState(false)
  const [actionError, setActionError] = useState('')

  // Browsers block audio until the first real interaction: warm it up once.
  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { once: true, passive: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const handleToggleSound = useCallback(() => {
    setSoundMuted(toggleSoundMuted())
  }, [])

  const handleSignOut = useCallback(async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('No pudimos cerrar la sesión:', error)
    }
  }, [])

  // Session lifecycle: only active when Supabase env vars exist.
  useEffect(() => {
    if (!isAuthEnabled()) return undefined

    let active = true

    getSession().then((current) => {
      if (!active) return
      setSession(current)
      setAuthReady(true)
    })

    const unsubscribe = onAuthChange((nextSession) => {
      setSession(nextSession)
      setAuthReady(true)
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  // Load and keep the diary synced in real time whenever the user changes
  // (skipped while logged out).
  const userId = session?.user?.id ?? null
  const canSyncTrips = authReady && (!isAuthEnabled() || Boolean(userId))

  useEffect(() => {
    if (!canSyncTrips) return undefined

    let active = true
    let refreshInFlight = false
    let hasSubscribedOnce = false

    const refreshTrips = async () => {
      if (!active || refreshInFlight) return
      refreshInFlight = true

      try {
        const data = await getTrips()
        if (!active) return
        setTrips(data)
        setDataError(false)
      } catch (error) {
        console.error('No pudimos cargar los viajes:', error)
        if (!active) return
        setDataError(true)
      } finally {
        refreshInFlight = false
        if (active) setIsLoading(false)
      }
    }

    refreshTrips()

    const unsubscribe = subscribeToTrips({
      onInsert: (trip) => setTrips((prev) => applyRealtimeInsert(prev, trip)),
      onUpdate: (trip) => setTrips((prev) => applyRealtimeUpdate(prev, trip)),
      onDelete: (id) => setTrips((prev) => prev.filter((trip) => trip.id !== id)),
      onStatus: (status, error) => {
        if (status === 'SUBSCRIBED') {
          // Al reconectar, recuperamos lo que haya cambiado mientras tanto.
          if (hasSubscribedOnce) refreshTrips()
          hasSubscribedOnce = true
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('Se interrumpió la sincronización en tiempo real:', error ?? status)
        }
      },
    })

    const handleAppResume = () => {
      if (document.visibilityState === 'visible') refreshTrips()
    }

    document.addEventListener('visibilitychange', handleAppResume)
    window.addEventListener('focus', handleAppResume)
    window.addEventListener('online', refreshTrips)

    return () => {
      active = false
      unsubscribe()
      document.removeEventListener('visibilitychange', handleAppResume)
      window.removeEventListener('focus', handleAppResume)
      window.removeEventListener('online', refreshTrips)
    }
  }, [canSyncTrips, userId])

  const pendingTrips = useMemo(
    () => trips.filter((trip) => trip.status === TRIP_STATUSES.PENDING),
    [trips]
  )

  const completedCount = useMemo(
    () => trips.filter((trip) => trip.status === TRIP_STATUSES.COMPLETED).length,
    [trips]
  )

  const handleCloseBoardingPass = useCallback(() => {
    markBoardingPassSeen()
    setShowBoardingPass(false)
  }, [])

  const handleOpenNewTrip = useCallback(() => {
    setEditingTrip(null)
    setIsFormOpen(true)
  }, [])

  const handleEditTrip = useCallback((trip) => {
    setEditingTrip(trip)
    setIsFormOpen(true)
  }, [])

  const handleSaveTrip = useCallback(
    async (payload) => {
      setActionError('')
      try {
        if (editingTrip) {
          const updated = await updateTrip(editingTrip.id, payload)
          if (updated) {
            setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
          }
        } else {
          const created = await createTrip(payload)
          setTrips((prev) => applyRealtimeInsert(prev, created))
        }
      } catch (error) {
        // El modal del formulario muestra el aviso y queda abierto para reintentar.
        console.error('No pudimos guardar el viaje:', error)
        throw error
      }
    },
    [editingTrip]
  )

  const celebrateCompletion = useCallback((id) => {
    setJustStampedId(id)
    playStamp()
    confetti({
      particleCount: 55,
      spread: 70,
      origin: { y: 0.72 },
      colors: ['#FB9600', '#8F4A08', '#F6C468', '#FFFCF6', '#FFE9C7'],
      disableForReducedMotion: true,
    })
    window.setTimeout(() => {
      setJustStampedId((current) => (current === id ? null : current))
    }, 900)
  }, [])

  const handleToggleStatus = useCallback(
    async (id) => {
      setActionError('')
      try {
        const updated = await toggleTripStatus(id)
        if (!updated) return
        setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))

        if (updated.status === TRIP_STATUSES.COMPLETED) {
          celebrateCompletion(updated.id)
        }
      } catch (error) {
        console.error('No pudimos cambiar el estado del viaje:', error)
        setActionError('No pudimos cambiar el estado del viaje. Revisá la conexión e intentá de nuevo.')
      }
    },
    [celebrateCompletion]
  )

  const handleRequestComplete = useCallback((trip) => {
    setMemoryTrip(trip)
  }, [])

  const handleSaveMemory = useCallback(
    async ({ photoUrl, photoNote }) => {
      if (!memoryTrip) return
      setActionError('')
      try {
        const updated = await completeTrip(memoryTrip.id, { photoUrl, photoNote })
        if (!updated) return
        setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
        setMemoryTrip(null)
        celebrateCompletion(updated.id)
      } catch (error) {
        // El modal del recuerdo muestra el aviso y queda abierto para reintentar.
        console.error('No pudimos guardar el recuerdo:', error)
        throw error
      }
    },
    [memoryTrip, celebrateCompletion]
  )

  const handleDeleteTrip = useCallback(async (id) => {
    setActionError('')
    try {
      const removed = await deleteTrip(id)
      if (removed) {
        setTrips((prev) => prev.filter((t) => t.id !== id))
      }
    } catch (error) {
      console.error('No pudimos eliminar el viaje:', error)
      setActionError('No pudimos eliminar el viaje. Revisá la conexión e intentá de nuevo.')
    }
  }, [])

  if (!authReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-cream px-4 text-sm text-ink-soft">
        Abriendo tu diario de viajes…
      </div>
    )
  }

  if (isAuthEnabled() && !session) {
    return <AuthGate />
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Sticky warm top bar */}
      <header className="sticky top-0 z-30 border-b border-sand/70 bg-cream/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <a
            href="#top"
            className="flex min-w-0 items-center gap-2 rounded-2xl text-ink no-underline max-[359px]:gap-1.5 sm:gap-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber text-paper shadow-soft max-[359px]:h-9 max-[359px]:w-9 sm:h-11 sm:w-11">
              <BalloonMark className="h-5 w-5 max-[359px]:h-4 max-[359px]:w-4 sm:h-6 sm:w-6" />
            </span>
            <div className="min-w-0">
              <span className="block text-lg leading-none font-bold tracking-tight text-cocoa-deep max-[359px]:text-base sm:text-xl">
                TripMe
              </span>
              <span className="brand-kicker mt-1 block whitespace-nowrap text-ink-soft">
                Diario de viajes
              </span>
            </div>
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 rounded-full border border-sand/80 bg-paper/80 p-1 shadow-xs md:flex"
          >
            <a
              href="#ruleta"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-amber-soft hover:text-cocoa-deep"
            >
              <Compass className="h-4 w-4 text-amber-deep" aria-hidden="true" />
              <span>Ruleta</span>
            </a>
            <a
              href="#tablero"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-amber-soft hover:text-cocoa-deep"
            >
              <Map className="h-4 w-4 text-amber-deep" aria-hidden="true" />
              <span>Destinos</span>
            </a>
            <button
              type="button"
              onClick={() => setShowBoardingPass(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-amber-soft hover:text-cocoa-deep"
            >
              <Ticket className="h-4 w-4 text-amber-deep" aria-hidden="true" />
              <span>Boarding Pass</span>
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 max-[359px]:gap-1 sm:gap-2">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={soundMuted}
              aria-label={soundMuted ? 'Activar los sonidos' : 'Silenciar los sonidos'}
              title={soundMuted ? 'Activar sonidos' : 'Silenciar sonidos'}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sand/80 bg-paper/80 text-cocoa transition-colors hover:bg-amber-soft hover:text-cocoa-deep max-[359px]:h-9 max-[359px]:w-9 sm:h-9 sm:w-9"
            >
              {soundMuted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <span className="hidden items-center gap-1.5 rounded-full border border-sand/80 bg-paper/80 px-3 py-1.5 text-xs font-semibold text-cocoa sm:inline-flex">
              <Stamp className="h-3.5 w-3.5 text-amber-deep" aria-hidden="true" />
              {completedCount} {completedCount === 1 ? 'sello' : 'sellos'}
            </span>
            <button
              type="button"
              onClick={handleOpenNewTrip}
              className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-cocoa px-3 py-2 text-xs font-semibold text-paper shadow-soft transition-colors hover:bg-cocoa-deep max-[359px]:px-2.5 sm:min-h-11 sm:gap-1.5 sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Nuevo destino</span>
              <span className="sm:hidden">Nuevo</span>
            </button>
            {isAuthEnabled() && (
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={`Cerrar sesión (${session?.user?.email ?? 'cuenta actual'})`}
                title={`Cerrar sesión · ${session?.user?.email ?? 'cuenta actual'}`}
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sand/80 bg-paper/80 text-cocoa transition-colors hover:bg-amber-soft hover:text-cocoa-deep max-[359px]:h-9 max-[359px]:w-9 sm:h-9 sm:w-9"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="top"
        className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 pt-5 pb-24 sm:space-y-12 sm:px-6 sm:py-8 sm:pb-12"
      >
        {/* Hero */}
        <section className="relative overflow-hidden rounded-card border border-sand/70 bg-gradient-to-br from-amber-soft via-cream to-paper shadow-soft">
          <div
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] sm:block"
            aria-hidden="true"
          >
            <HeroIllustration />
          </div>

          <div className="relative px-5 py-7 sm:px-9 sm:py-10 lg:max-w-[62%]">
            <h1 className="text-3xl leading-[1.08] font-bold text-cocoa-deep sm:text-4xl lg:text-[2.7rem]">
              Nuestros próximos viajes, a un giro de distancia
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
              Entre Alemania, escapadas por Europa y nuestra querida Colombia: guarda ideas, gira
              la ruleta cuando no sepamos qué elegir y colecciona sellos de recuerdos.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#ruleta"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-amber px-6 py-3 text-sm font-semibold text-cocoa-deep shadow-soft transition-colors hover:bg-amber-deep hover:text-paper"
              >
                Girar la ruleta
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#tablero"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-cocoa/20 bg-paper/80 px-6 py-3 text-sm font-semibold text-cocoa transition-colors hover:border-cocoa/40 hover:bg-paper"
              >
                <Map className="h-4 w-4" aria-hidden="true" />
                Ver destinos
              </a>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-sand/80 bg-paper/90 px-4 py-3 shadow-xs">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-soft text-cocoa">
                  <Compass className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-2xl leading-none font-bold text-cocoa">
                    {pendingTrips.length}
                  </p>
                  <p className="label-caps mt-1 text-[10px] text-ink-soft">Por descubrir</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-cocoa px-4 py-3 text-paper shadow-soft">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-gold">
                  <Stamp className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-2xl leading-none font-bold text-paper">{completedCount}</p>
                  <p className="label-caps mt-1 text-[10px] text-paper/70">Viajes cumplidos</p>
                </div>
              </div>
            </div>
          </div>

          {/* Compact illustration for small screens */}
          <div className="relative h-36 w-full sm:hidden" aria-hidden="true">
            <div className="absolute inset-0">
              <HeroIllustration />
            </div>
          </div>
        </section>

        {dataError && (
          <div
            role="alert"
            className="rounded-card border border-amber/50 bg-amber-soft/70 px-4 py-3 text-sm text-cocoa-deep"
          >
            No pudimos cargar el diario compartido. Revisá la conexión y recargá la página.
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {actionError}
          </div>
        )}

        {isLoading ? (
          <div className="rounded-card border border-sand/80 bg-paper p-12 text-center text-sm text-ink-soft shadow-soft">
            Abriendo el diario de viajes…
          </div>
        ) : (
          <>
            {/* La Ruleta TripMe */}
            <div id="ruleta" className="scroll-mt-28">
              <TripRoulette
                pendingTrips={pendingTrips}
                onStampWinner={handleToggleStatus}
                onOpenNewTrip={handleOpenNewTrip}
              />
            </div>

            {/* Tablero de Notas y Destinos */}
            <div id="tablero" className="scroll-mt-28">
              <TripBoard
                trips={trips}
                justStampedId={justStampedId}
                onToggleStatus={handleToggleStatus}
                onCompleteTrip={handleRequestComplete}
                onOpenNewTrip={handleOpenNewTrip}
                onEditTrip={handleEditTrip}
                onDeleteTrip={handleDeleteTrip}
              />
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-sand/70 bg-paper/60 py-8 pb-28 text-center text-xs text-ink-soft sm:pb-8">
        <p className="px-4 text-sm font-semibold tracking-tight text-cocoa">TripMe</p>
      </footer>

      {/* Docked bottom nav (mobile) */}
      <nav
        aria-label="Navegación rápida"
        className="fixed bottom-0 left-0 right-0 z-40 w-full border-t border-white/10 bg-cocoa/95 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] shadow-[0_-14px_34px_-18px_rgba(74,44,18,0.65)] backdrop-blur-xl sm:hidden"
      >
        <div className="mx-auto flex w-full max-w-md items-stretch justify-around gap-1 px-2 py-1.5">
          <a
            href="#ruleta"
            className="flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-medium text-paper/80 transition-colors hover:text-paper active:bg-white/10"
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
            <span className="max-w-full truncate">Ruleta</span>
          </a>
          <a
            href="#tablero"
            className="flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-medium text-paper/80 transition-colors hover:text-paper active:bg-white/10"
          >
            <Luggage className="h-5 w-5" aria-hidden="true" />
            <span className="max-w-full truncate">Destinos</span>
          </a>
          <button
            type="button"
            onClick={() => setShowBoardingPass(true)}
            className="flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[10px] font-medium text-paper/80 transition-colors hover:text-paper active:bg-white/10"
          >
            <Ticket className="h-5 w-5" aria-hidden="true" />
            <span className="max-w-full truncate">Pase</span>
          </button>
          <button
            type="button"
            onClick={handleOpenNewTrip}
            className="flex min-h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl bg-amber px-1 py-1.5 text-[10px] font-semibold text-cocoa-deep active:bg-amber-deep active:text-paper"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span className="max-w-full truncate">Nuevo</span>
          </button>
        </div>
      </nav>

      {/* Welcome Boarding Pass Modal */}
      <BoardingPassModal isOpen={showBoardingPass} onBoard={handleCloseBoardingPass} />

      {/* Complete trip: save a polaroid memory */}
      <TripMemoryModal
        isOpen={Boolean(memoryTrip)}
        trip={memoryTrip}
        onClose={() => setMemoryTrip(null)}
        onConfirm={handleSaveMemory}
      />

      {/* Add / Edit Destination Modal */}
      <TripFormModal
        isOpen={isFormOpen}
        editingTrip={editingTrip}
        onClose={() => {
          setIsFormOpen(false)
          setEditingTrip(null)
        }}
        onSave={handleSaveTrip}
      />
    </div>
  )
}
