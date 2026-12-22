/**
 * Synthesized UI sounds for TripMe.
 *
 * Everything here is generated at runtime with the native Web Audio API:
 * no audio files, no external libraries. The AudioContext is created lazily
 * on the first user interaction so we never trip the browser autoplay policy.
 */

const STORAGE_KEY = 'tripme_sound_muted_v1'

/** Global output level. Individual sounds stay well below this ceiling. */
const MASTER_VOLUME = 0.5

/** Warm major-7 arpeggio used for celebration moments (C5 → C6). */
const CELEBRATION_NOTES = [523.25, 659.25, 783.99, 987.77, 1046.5]

let audioContext = null
let masterGain = null
let muted = readMutedPreference()
let lastTickAt = 0

function readMutedPreference() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function getAudioContext() {
  if (typeof window === 'undefined') return null

  const AudioCtor = window.AudioContext || window.webkitAudioContext
  if (!AudioCtor) return null

  if (!audioContext) {
    audioContext = new AudioCtor()
    masterGain = audioContext.createGain()
    masterGain.gain.value = MASTER_VOLUME
    masterGain.connect(audioContext.destination)
  }

  return audioContext
}

/**
 * Returns a running context or null when sound is off/unavailable.
 * Resuming inside a user gesture is what satisfies the autoplay policy.
 */
function prepare() {
  if (muted) return null

  const ctx = getAudioContext()
  if (!ctx) return null

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // The browser refused to resume; stay silent instead of throwing.
    })
  }

  return ctx
}

/**
 * Creates/resumes the shared AudioContext after a user gesture.
 * Safe to call as often as you like.
 */
export function unlockAudio() {
  prepare()
}

function createNoiseBuffer(ctx, seconds) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1
  }

  return buffer
}

/** Filtered white noise with a fast envelope: paper tearing on a die-cut ticket. */
export function playTicketTear() {
  const ctx = prepare()
  if (!ctx) return

  const now = ctx.currentTime
  const duration = 0.28

  const noise = ctx.createBufferSource()
  noise.buffer = createNoiseBuffer(ctx, duration)

  // The band-pass slides down, which reads as the tear losing energy.
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 0.9
  band.frequency.setValueAtTime(2600, now)
  band.frequency.exponentialRampToValueAtTime(900, now + duration)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  noise.connect(band).connect(gain).connect(masterGain)
  noise.start(now)
  noise.stop(now + duration)
}

/** Short wooden tick for every slice that crosses the roulette pointer. */
export function playWheelTick() {
  const ctx = prepare()
  if (!ctx) return

  // At full speed the wheel crosses several slices per frame: keep it musical.
  const nowMs = performance.now()
  if (nowMs - lastTickAt < 32) return
  lastTickAt = nowMs

  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1180, now)
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.05)

  const body = ctx.createBiquadFilter()
  body.type = 'lowpass'
  body.frequency.value = 2400

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)

  osc.connect(body).connect(gain).connect(masterGain)
  osc.start(now)
  osc.stop(now + 0.08)
}

/** Dry, low thump plus an ink-on-paper transient: a rubber stamp landing. */
export function playStamp() {
  const ctx = prepare()
  if (!ctx) return

  const now = ctx.currentTime

  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(170, now)
  thump.frequency.exponentialRampToValueAtTime(52, now + 0.12)

  const thumpGain = ctx.createGain()
  thumpGain.gain.setValueAtTime(0.0001, now)
  thumpGain.gain.exponentialRampToValueAtTime(0.34, now + 0.006)
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13)

  thump.connect(thumpGain).connect(masterGain)
  thump.start(now)
  thump.stop(now + 0.14)

  // Tiny high-passed noise burst for the paper texture.
  const ink = ctx.createBufferSource()
  ink.buffer = createNoiseBuffer(ctx, 0.05)

  const inkFilter = ctx.createBiquadFilter()
  inkFilter.type = 'highpass'
  inkFilter.frequency.value = 1400

  const inkGain = ctx.createGain()
  inkGain.gain.setValueAtTime(0.09, now)
  inkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)

  ink.connect(inkFilter).connect(inkGain).connect(masterGain)
  ink.start(now)
  ink.stop(now + 0.05)
}

/** Soft ascending arpeggio for confetti / celebration moments. */
export function playCelebration() {
  const ctx = prepare()
  if (!ctx) return

  const start = ctx.currentTime

  CELEBRATION_NOTES.forEach((frequency, index) => {
    const at = start + index * 0.085
    const duration = 0.42

    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(frequency, at)

    // A quieter sine an octave up adds air without harshness.
    const shimmer = ctx.createOscillator()
    shimmer.type = 'sine'
    shimmer.frequency.setValueAtTime(frequency * 2, at)

    const tone = ctx.createBiquadFilter()
    tone.type = 'lowpass'
    tone.frequency.value = 3200

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.085, at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)

    const shimmerGain = ctx.createGain()
    shimmerGain.gain.setValueAtTime(0.0001, at)
    shimmerGain.gain.exponentialRampToValueAtTime(0.025, at + 0.02)
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, at + duration)

    osc.connect(tone).connect(gain).connect(masterGain)
    shimmer.connect(shimmerGain).connect(masterGain)

    osc.start(at)
    osc.stop(at + duration)
    shimmer.start(at)
    shimmer.stop(at + duration)
  })
}

/** Current mute preference, read from localStorage on first load. */
export function isSoundMuted() {
  return muted
}

/** Persists the preference and returns the new value. */
export function setSoundMuted(next) {
  muted = Boolean(next)

  try {
    window.localStorage.setItem(STORAGE_KEY, String(muted))
  } catch {
    // Storage can be blocked; the in-memory value still works.
  }

  // Unmuting is a user gesture, so it is a good moment to wake the context.
  if (!muted) unlockAudio()

  return muted
}

export function toggleSoundMuted() {
  return setSoundMuted(!muted)
}
