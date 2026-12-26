/**
 * TripMe — Capa de datos desacoplada (Data Access Layer).
 *
 * Dos modos, elegidos por entorno:
 *
 * - **Supabase** (recomendado): cuando existen `VITE_SUPABASE_URL` y
 *   `VITE_SUPABASE_ANON_KEY`. Los datos viven en Postgres y las fotos en
 *   Storage, así que las dos personas ven el mismo diario al instante.
 *   El esquema está en `supabase/schema.sql`.
 * - **Local**: sin variables de entorno, persiste en `localStorage` con los
 *   5 planes de ejemplo. Sirve para desarrollar sin backend.
 *
 * La UI no cambia entre modos: todas las funciones son async y devuelven la
 * misma forma de objeto.
 */

import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'

export const TRIP_STATUSES = {
  PENDING: 'Pendiente',
  COMPLETED: 'Cumplido',
}

export const DEFAULT_LOCATIONS = ['Alemania', 'Europa', 'Colombia']

const PHOTO_BUCKET = 'trip-photos'
const STORAGE_KEY = 'tripme_trips_v1'
const BOARDING_SEEN_KEY = 'tripme_boarding_seen_v1'
const BOARDING_TORN_KEY = 'tripme_boarding_torn_v1'

export const INITIAL_TRIPS = [
  {
    id: 'trip-baviera-01',
    title: 'Ruta por Baviera y Neuschwanstein',
    location: 'Alemania',
    bestSeason: 'Septiembre – Octubre',
    notes:
      'Recorrer Füssen, subir al mirador Marienbrücke y brindar con pretzels recién horneados y Käsespätzle casero.',
    status: TRIP_STATUSES.PENDING,
    completedAt: null,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'trip-hamburgo-02',
    title: 'Canales de Speicherstadt y Elbphilharmonie',
    location: 'Alemania',
    bestSeason: 'Mayo – Septiembre',
    notes:
      'Pasear al atardecer entre ladrillos rojos junto al Elba, probar Franzbrötchen de canela y escuchar música en la plaza panorámica.',
    status: TRIP_STATUSES.PENDING,
    completedAt: null,
    createdAt: '2026-12-02T10:00:00.000Z',
  },
  {
    id: 'trip-lisboa-03',
    title: 'Tranvía por Alfama y atardecer en Lisboa',
    location: 'Europa',
    bestSeason: 'Abril – Junio',
    notes:
      'Subir a los miradores de Santa Luzia, escuchar fado en una taberna pequeña y desayunar pastéis de nata tibios en Belém.',
    status: TRIP_STATUSES.PENDING,
    completedAt: null,
    createdAt: '2026-12-03T10:00:00.000Z',
  },
  {
    id: 'trip-cocora-04',
    title: 'Valle del Cocora y pueblos del Quindío',
    location: 'Colombia',
    bestSeason: 'Enero – Marzo',
    notes:
      'Caminar entre palmas de cera en Salento, hacer cata de café de origen en una finca familiar y almorzar trucha con patacón.',
    status: TRIP_STATUSES.PENDING,
    completedAt: null,
    createdAt: '2026-12-04T10:00:00.000Z',
  },
  {
    id: 'trip-cartagena-05',
    title: 'Murallas, ceviche y brisa en Cartagena',
    location: 'Colombia',
    bestSeason: 'Diciembre – Abril',
    notes:
      'Caminar por las calles coloridas de Getsemaní, probar ceviche de mango y ver caer el sol desde las murallas frente al Caribe.',
    status: TRIP_STATUSES.COMPLETED,
    completedAt: '2026-08-18T18:30:00.000Z',
    createdAt: '2026-12-05T10:00:00.000Z',
  },
]

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `trip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/* -------------------------------------------------------------------------- */
/* Local mode                                                                 */
/* -------------------------------------------------------------------------- */

function readStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_TRIPS))
      return [...INITIAL_TRIPS]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return [...INITIAL_TRIPS]
    }
    return parsed
  } catch {
    return [...INITIAL_TRIPS]
  }
}

function writeStorage(trips) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trips))
  } catch {
    // Ignorar errores de cuota si localStorage está restringido
  }
}

/* -------------------------------------------------------------------------- */
/* Supabase mode                                                              */
/* -------------------------------------------------------------------------- */

/** Postgres row (snake_case) → app object (camelCase). */
function rowToTrip(row) {
  return {
    id: row.id,
    title: row.title,
    location: row.location,
    notes: row.notes,
    bestSeason: row.best_season,
    status: row.status,
    completedAt: row.completed_at,
    photoUrl: row.photo_url,
    photoNote: row.photo_note,
    createdAt: row.created_at,
  }
}

let cachedDiaryId = null

/** The shared diary both accounts belong to. */
async function getDiaryId() {
  if (cachedDiaryId) return cachedDiaryId

  const { data, error } = await supabase
    .from('diary_members')
    .select('diary_id')
    .limit(1)
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('Tu usuario todavía no pertenece a ningún diario.')

  cachedDiaryId = data.diary_id
  return cachedDiaryId
}

/**
 * Uploads a compressed data URL to Storage and returns its public URL.
 * Already-hosted URLs and nulls pass through untouched.
 */
async function resolvePhotoUrl(tripId, photoUrl) {
  if (!photoUrl || !photoUrl.startsWith('data:')) return photoUrl

  const response = await fetch(photoUrl)
  const blob = await response.blob()
  const path = `${tripId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`

  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  })

  if (error) throw error

  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Obtiene todos los planes de viaje ordenados del más reciente al más antiguo.
 * @returns {Promise<Array>}
 */
export async function getTrips() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('trips')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    return (data ?? []).map(rowToTrip)
  }

  const trips = readStorage()
  return [...trips].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

/**
 * Suscribe a los cambios en tiempo real de la tabla `trips` con Supabase
 * Realtime (`postgres_changes`). Devuelve una función de limpieza que quita
 * el canal del cliente.
 *
 * En modo local no hay backend que escuchar: devuelve un no-op.
 *
 * @param {{
 *   onInsert?: (trip: Object) => void,
 *   onUpdate?: (trip: Object) => void,
 *   onDelete?: (id: string) => void,
 *   onStatus?: (status: string, error?: Error) => void,
 * }} handlers
 * @returns {() => void}
 */
export function subscribeToTrips({ onInsert, onUpdate, onDelete, onStatus } = {}) {
  if (!isSupabaseConfigured || !supabase) return () => {}

  const channel = supabase
    .channel('trips-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'trips' },
      (payload) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          onInsert?.(rowToTrip(payload.new))
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          onUpdate?.(rowToTrip(payload.new))
        } else if (payload.eventType === 'DELETE' && payload.old?.id) {
          onDelete?.(payload.old.id)
        }
      }
    )
    .subscribe((status, error) => {
      onStatus?.(status, error)
    })

  return () => {
    void supabase.removeChannel(channel)
  }
}

/**
 * Crea un nuevo plan de viaje en estado 'Pendiente'.
 * @param {{ title: string, location: string, notes: string, bestSeason?: string }} payload
 * @returns {Promise<Object>}
 */
export async function createTrip(payload) {
  if (isSupabaseConfigured) {
    const diaryId = await getDiaryId()

    const { data, error } = await supabase
      .from('trips')
      .insert({
        diary_id: diaryId,
        title: payload.title.trim(),
        location: payload.location.trim(),
        notes: payload.notes.trim(),
        best_season: (payload.bestSeason || '').trim(),
      })
      .select()
      .single()

    if (error) throw error

    return rowToTrip(data)
  }

  const trips = readStorage()
  const newTrip = {
    id: generateId(),
    title: payload.title.trim(),
    location: payload.location.trim(),
    notes: payload.notes.trim(),
    bestSeason: (payload.bestSeason || '').trim(),
    status: TRIP_STATUSES.PENDING,
    completedAt: null,
    photoUrl: null,
    photoNote: '',
    createdAt: new Date().toISOString(),
  }
  const updated = [newTrip, ...trips]
  writeStorage(updated)
  return newTrip
}

/**
 * Actualiza los campos editables de un plan existente.
 * @param {string} id
 * @param {Partial<{ title: string, location: string, notes: string, bestSeason: string }>} patch
 * @returns {Promise<Object|null>}
 */
export async function updateTrip(id, patch) {
  if (isSupabaseConfigured) {
    const rowPatch = {}

    if (patch.title !== undefined) rowPatch.title = patch.title.trim()
    if (patch.location !== undefined) rowPatch.location = patch.location.trim()
    if (patch.notes !== undefined) rowPatch.notes = patch.notes.trim()
    if (patch.bestSeason !== undefined) rowPatch.best_season = patch.bestSeason.trim()

    const { data, error } = await supabase
      .from('trips')
      .update(rowPatch)
      .eq('id', id)
      .select()
      .maybeSingle()

    if (error) throw error

    return data ? rowToTrip(data) : null
  }

  const trips = readStorage()
  let updatedTrip = null
  const updated = trips.map((trip) => {
    if (trip.id !== id) return trip
    updatedTrip = {
      ...trip,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : trip.title,
      location: patch.location !== undefined ? patch.location.trim() : trip.location,
      notes: patch.notes !== undefined ? patch.notes.trim() : trip.notes,
      bestSeason: patch.bestSeason !== undefined ? patch.bestSeason.trim() : trip.bestSeason,
    }
    return updatedTrip
  })
  writeStorage(updated)
  return updatedTrip
}

/**
 * Alterna o fija el estado entre 'Pendiente' y 'Cumplido', registrando la fecha del sello.
 * @param {string} id
 * @param {string} [nextStatus]
 * @returns {Promise<Object|null>}
 */
export async function toggleTripStatus(id, nextStatus) {
  if (isSupabaseConfigured) {
    const { data: current, error: readError } = await supabase
      .from('trips')
      .select('status')
      .eq('id', id)
      .maybeSingle()

    if (readError) throw readError
    if (!current) return null

    const targetStatus =
      nextStatus ??
      (current.status === TRIP_STATUSES.COMPLETED
        ? TRIP_STATUSES.PENDING
        : TRIP_STATUSES.COMPLETED)

    const { data, error } = await supabase
      .from('trips')
      .update({
        status: targetStatus,
        completed_at:
          targetStatus === TRIP_STATUSES.COMPLETED ? new Date().toISOString() : null,
      })
      .eq('id', id)
      .select()
      .maybeSingle()

    if (error) throw error

    return data ? rowToTrip(data) : null
  }

  const trips = readStorage()
  let updatedTrip = null
  const updated = trips.map((trip) => {
    if (trip.id !== id) return trip
    const targetStatus =
      nextStatus ??
      (trip.status === TRIP_STATUSES.COMPLETED
        ? TRIP_STATUSES.PENDING
        : TRIP_STATUSES.COMPLETED)

    updatedTrip = {
      ...trip,
      status: targetStatus,
      completedAt:
        targetStatus === TRIP_STATUSES.COMPLETED ? new Date().toISOString() : null,
    }
    return updatedTrip
  })
  writeStorage(updated)
  return updatedTrip
}

/**
 * Marca un viaje como 'Cumplido' y guarda el recuerdo del momento.
 *
 * `photoUrl` puede ser un data URL (foto ya comprimida por `compressImage`):
 * en modo Supabase se sube a Storage y se guarda la URL pública.
 *
 * @param {string} id
 * @param {{ photoUrl?: string|null, photoNote?: string }} [memory]
 * @returns {Promise<Object|null>}
 */
export async function completeTrip(id, memory = {}) {
  if (isSupabaseConfigured) {
    const { data: existing, error: readError } = await supabase
      .from('trips')
      .select('photo_url, photo_note')
      .eq('id', id)
      .maybeSingle()

    if (readError) throw readError
    if (!existing) return null

    const nextPhoto = hasOwn(memory, 'photoUrl')
      ? (memory.photoUrl ?? null)
      : (existing.photo_url ?? null)

    const { data, error } = await supabase
      .from('trips')
      .update({
        status: TRIP_STATUSES.COMPLETED,
        completed_at: new Date().toISOString(),
        photo_url: await resolvePhotoUrl(id, nextPhoto),
        photo_note: hasOwn(memory, 'photoNote')
          ? (memory.photoNote ?? '').trim()
          : (existing.photo_note ?? ''),
      })
      .eq('id', id)
      .select()
      .maybeSingle()

    if (error) throw error

    return data ? rowToTrip(data) : null
  }

  const trips = readStorage()
  let updatedTrip = null

  const updated = trips.map((trip) => {
    if (trip.id !== id) return trip

    updatedTrip = {
      ...trip,
      status: TRIP_STATUSES.COMPLETED,
      completedAt: new Date().toISOString(),
      photoUrl: hasOwn(memory, 'photoUrl')
        ? (memory.photoUrl ?? null)
        : (trip.photoUrl ?? null),
      photoNote: hasOwn(memory, 'photoNote')
        ? (memory.photoNote ?? '').trim()
        : (trip.photoNote ?? ''),
    }
    return updatedTrip
  })

  writeStorage(updated)
  return updatedTrip
}

/**
 * Elimina un plan de viaje por su ID.
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function deleteTrip(id) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('trips').delete().eq('id', id).select('id')

    if (error) throw error

    return (data ?? []).length > 0
  }

  const trips = readStorage()
  const filtered = trips.filter((trip) => trip.id !== id)
  writeStorage(filtered)
  return filtered.length !== trips.length
}

/**
 * Restaura los 5 planes iniciales de ejemplo.
 * En modo Supabase reemplaza el contenido del diario compartido.
 * @returns {Promise<Array>}
 */
export async function resetSampleTrips() {
  if (isSupabaseConfigured) {
    const diaryId = await getDiaryId()

    const { error: deleteError } = await supabase.from('trips').delete().eq('diary_id', diaryId)
    if (deleteError) throw deleteError

    const rows = INITIAL_TRIPS.map((trip) => ({
      diary_id: diaryId,
      title: trip.title,
      location: trip.location,
      notes: trip.notes,
      best_season: trip.bestSeason,
      status: trip.status,
      completed_at: trip.completedAt,
      created_at: trip.createdAt,
    }))

    const { error: insertError } = await supabase.from('trips').insert(rows)
    if (insertError) throw insertError

    return getTrips()
  }

  writeStorage([...INITIAL_TRIPS])
  return getTrips()
}

export function hasSeenBoardingPass() {
  try {
    return window.localStorage.getItem(BOARDING_SEEN_KEY) === 'true'
  } catch {
    return false
  }
}

export function markBoardingPassSeen() {
  try {
    window.localStorage.setItem(BOARDING_SEEN_KEY, 'true')
  } catch {
    // No-op
  }
}

/**
 * Indica si la usuaria ya rasgó el talón del pase de cumpleaños.
 * Permite reabrirlo directamente desplegado en visitas posteriores.
 */
export function hasTornBoardingPass() {
  try {
    return window.localStorage.getItem(BOARDING_TORN_KEY) === 'true'
  } catch {
    return false
  }
}

export function markBoardingPassTorn() {
  try {
    window.localStorage.setItem(BOARDING_TORN_KEY, 'true')
  } catch {
    // No-op
  }
}

export function resetBoardingPassTorn() {
  try {
    window.localStorage.removeItem(BOARDING_TORN_KEY)
  } catch {
    // No-op
  }
}
