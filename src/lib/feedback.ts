/**
 * Haptics and quiet sound cues, on-device only: the vibration motor where the
 * browser exposes it, and short synthesised tones (no audio files to load).
 * Both can be switched off, and the choice is remembered on this device.
 */
export type Cue = 'tap' | 'tick' | 'success' | 'error' | 'copy' | 'open'

const STORAGE_KEY = 'card-crate.senses.v1'

const HAPTICS: Record<Cue, number | number[]> = {
  tap: 8,
  tick: 6,
  success: [12, 36, 20],
  error: [26, 56, 26],
  copy: [10, 26, 10],
  open: [6, 18, 6],
}

const TONES: Record<Cue, { freq: number; length: number; type: OscillatorType; to: number }> = {
  tap: { freq: 700, length: 0.04, type: 'triangle', to: 700 },
  tick: { freq: 920, length: 0.028, type: 'triangle', to: 920 },
  success: { freq: 520, length: 0.15, type: 'sine', to: 880 },
  error: { freq: 320, length: 0.2, type: 'sawtooth', to: 190 },
  copy: { freq: 980, length: 0.07, type: 'sine', to: 1240 },
  open: { freq: 600, length: 0.06, type: 'sine', to: 760 },
}

export type Senses = { haptics: boolean; sound: boolean }

const DEFAULT_SENSES: Senses = { haptics: true, sound: true }

let senses: Senses = readSenses()
let audio: AudioContext | null = null
let lastAt = 0

function readSenses(): Senses {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SENSES }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SENSES }
    const parsed = JSON.parse(raw) as Partial<Senses>
    return {
      haptics: parsed.haptics !== false,
      sound: parsed.sound !== false,
    }
  } catch {
    return { ...DEFAULT_SENSES }
  }
}

export function getSenses(): Senses {
  return senses
}

export function setSenses(patch: Partial<Senses>): Senses {
  senses = { ...senses, ...patch }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(senses))
  } catch {
    // Private mode: the choice holds for this visit only.
  }
  return senses
}

/** A vibration where the browser allows one. Never throws, never delays. */
export function haptic(cue: Cue): void {
  if (!senses.haptics) return
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  try {
    navigator.vibrate(HAPTICS[cue])
  } catch {
    // Some browsers ship the method but refuse the call.
  }
}

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audio) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    try {
      audio = new Ctor()
    } catch {
      return null
    }
  }
  if (audio.state === 'suspended') void audio.resume()
  return audio
}

/** One short tone. Browsers keep audio asleep until the first tap, so this is
 *  silent on the very first gesture and works from then on. */
export function sound(cue: Cue): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  // A saved card earns the spring greeting rather than a plain beep.
  if (cue === 'success') {
    springChime()
    return
  }
  const tone = TONES[cue]
  const start = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = tone.type
  osc.frequency.setValueAtTime(tone.freq, start)
  if (tone.to !== tone.freq) {
    osc.frequency.exponentialRampToValueAtTime(tone.to, start + tone.length)
  }
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(0.16, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.length)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(start + tone.length + 0.02)
}

/** Both senses at once, rate-limited so a fast batch does not buzz a machine. */
export function feedback(cue: Cue): void {
  const now = Date.now()
  if (cue === 'tick') {
    if (now - lastAt < 90) return
    lastAt = now
  }
  haptic(cue)
  sound(cue)
}

type ZipRun = {
  bed: GainNode
  filter: BiquadFilterNode
  source: AudioBufferSourceNode
  noise: AudioBuffer
  travel: number
  lastTooth: number
}

let zipRun: ZipRun | null = null
let zipTravel = 0
let zipMoved = 0

/** Dry fabric: brown noise for the body of the run, a little white for grain. */
function fabricNoise(ctx: AudioContext): AudioBuffer {
  const frames = Math.floor(ctx.sampleRate * 0.5)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let brown = 0
  for (let i = 0; i < frames; i += 1) {
    const white = Math.random() * 2 - 1
    brown = (brown + 0.02 * white) / 1.02
    data[i] = brown * 3.4 + white * 0.32
  }
  return buffer
}

/** One tooth letting go: a filtered noise tick, gone in 32 ms. */
function toothChatter(ctx: AudioContext, buffer: AudioBuffer, rate: number, level: number): void {
  const at = ctx.currentTime
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 3100
  band.Q.value = 1.2
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(level, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.032)
  source.connect(band)
  band.connect(gain)
  gain.connect(ctx.destination)
  source.start(at, Math.random() * 0.3, 0.05)
}

/**
 * One noise bed whose level follows the thumb, plus a tooth click every few
 * pixels of travel. Nothing is scheduled per pointermove: the bed only changes
 * gain, and clicks are gated by distance and a 28 ms floor, so a slow pull
 * clicks apart, a fast pull reads as one short "chrr", and a finger held still
 * goes quiet. zipStart() is called on pointerdown, zipStop()/zipFinish() on
 * release, so no clip outlives the gesture.
 */
export function zipStart(): void {
  zipTravel = 0
  zipMoved = 0
  haptic('tick')
  if (!senses.sound) return
  if (zipRun) return
  const ctx = context()
  if (!ctx) return
  const noise = fabricNoise(ctx)
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 2200
  filter.Q.value = 0.7
  const bed = ctx.createGain()
  bed.gain.setValueAtTime(0.0001, ctx.currentTime)
  source.connect(filter)
  filter.connect(bed)
  bed.connect(ctx.destination)
  source.start()
  zipRun = { bed, filter, source, noise, travel: 0, lastTooth: 0 }
}

/** Call on every pointermove while dragging: distance in px, elapsed in ms. */
export function zipMove(distance: number, elapsed: number): void {
  const step = Math.abs(distance)
  if (!step) return
  zipTravel += step
  zipMoved += step
  if (zipMoved > 56) {
    zipMoved = 0
    haptic('tick')
  }
  const run = zipRun
  if (!run || !audio) return
  const ctx = audio
  const now = ctx.currentTime
  const speed = step / Math.max(8, elapsed)
  const loud = Math.min(0.08, 0.014 + speed * 0.055)
  run.bed.gain.setTargetAtTime(speed < 0.06 ? 0.0004 : loud, now, 0.025)
  run.filter.frequency.setTargetAtTime(1700 + Math.min(3000, speed * 2200), now, 0.04)
  const pitch = speed > 1.5 ? 7 : 11
  if (zipTravel >= pitch && now - run.lastTooth > 0.028) {
    zipTravel = 0
    run.lastTooth = now
    toothChatter(ctx, run.noise, 0.9 + Math.random() * 0.3, speed > 1.5 ? 0.032 : 0.052)
  }
}

function bedOut(seconds: number): void {
  if (!zipRun || !audio) {
    zipRun = null
    return
  }
  const { bed, source } = zipRun
  const ctx = audio
  try {
    bed.gain.cancelScheduledValues(ctx.currentTime)
    bed.gain.setTargetAtTime(0.0001, ctx.currentTime, seconds)
    source.stop(ctx.currentTime + seconds * 6)
  } catch {
    // Already stopped by the browser.
  }
  zipRun = null
}

/** The finger let go, or the drag turned vertical: fade out, no metal. */
export function zipStop(): void {
  bedOut(0.02)
}

/**
 * The thumb stopped moving but is still down: drop straight to silence without
 * tearing the noise bed down, so the next pixel of travel can speak again.
 */
export function zipHold(): void {
  if (!zipRun || !audio) return
  try {
    zipRun.bed.gain.cancelScheduledValues(audio.currentTime)
    zipRun.bed.gain.setTargetAtTime(0.0001, audio.currentTime, 0.015)
  } catch {
    // The bed was already released by the browser.
  }
}

/** The zip reached the end: a restrained metal stop, then quiet. */
export function zipFinish(): void {
  if (zipRun && senses.sound && audio) {
    const ctx = audio
    const at = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1750, at)
    osc.frequency.exponentialRampToValueAtTime(880, at + 0.07)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.06, at + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.1)
    toothChatter(ctx, zipRun.noise, 0.8, 0.06)
  }
  bedOut(0.015)
}

/* --- Spring air -----------------------------------------------------------
 * One synth koto drifting on the yo scale (D E G A B), the five tones Japanese
 * spring tunes lean on, over a low drone and a wide delay for the room. No
 * samples: a phone pays nothing to load it, and it can stop on a hidden tab.
 */
const YO = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33]

/** A plucked string: a triangle body, a sine an octave up for the bright ping,
 *  and a filter that closes as the note dies — what makes it read as koto
 *  rather than as a beep. */
function koto(ctx: AudioContext, freq: number, at: number, level: number, decay: number, out: AudioNode): void {
  const body = ctx.createOscillator()
  const ping = ctx.createOscillator()
  const bodyGain = ctx.createGain()
  const pingGain = ctx.createGain()
  const filter = ctx.createBiquadFilter()
  body.type = 'triangle'
  ping.type = 'sine'
  body.frequency.setValueAtTime(freq, at)
  ping.frequency.setValueAtTime(freq * 2, at)
  body.detune.setValueAtTime(-4, at)
  filter.type = 'lowpass'
  filter.Q.value = 0.9
  filter.frequency.setValueAtTime(Math.min(9000, freq * 9), at)
  filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 2.2), at + decay)
  bodyGain.gain.setValueAtTime(0.0001, at)
  bodyGain.gain.exponentialRampToValueAtTime(level, at + 0.008)
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + decay)
  pingGain.gain.setValueAtTime(0.0001, at)
  pingGain.gain.exponentialRampToValueAtTime(level * 0.3, at + 0.005)
  pingGain.gain.exponentialRampToValueAtTime(0.0001, at + decay * 0.45)
  body.connect(bodyGain)
  ping.connect(pingGain)
  bodyGain.connect(filter)
  pingGain.connect(filter)
  filter.connect(out)
  body.start(at)
  ping.start(at)
  body.stop(at + decay + 0.05)
  ping.stop(at + decay + 0.05)
}

/** The success cue: three rising koto notes, a small spring greeting. */
export function springChime(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  const room = ctx.createGain()
  room.gain.value = 0.5
  room.connect(ctx.destination)
  const delay = ctx.createDelay(0.6)
  delay.delayTime.value = 0.26
  const tail = ctx.createGain()
  tail.gain.value = 0.3
  const roomTone = ctx.createBiquadFilter()
  roomTone.type = 'lowpass'
  roomTone.frequency.value = 2400
  delay.connect(roomTone)
  roomTone.connect(tail)
  tail.connect(delay)
  delay.connect(room)
  room.connect(delay)
  const notes = [0, 2, 4]
  notes.forEach((step, index) => {
    koto(ctx, YO[step] * 2, at + index * 0.11, 0.14, 0.9, room)
  })
}

/* --- Unboxing, import, stamp: short original cues ------------------------- */

/** Paper rustle: a band of noise that opens and closes in a breath. */
export function paperFlutter(seconds = 0.5): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  const frames = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let brown = 0
  for (let i = 0; i < frames; i += 1) {
    const white = Math.random() * 2 - 1
    brown = (brown + 0.02 * white) / 1.02
    data[i] = (brown * 2.2 + white * 0.5) * (1 - i / frames) ** 1.6
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.setValueAtTime(900, at)
  band.frequency.exponentialRampToValueAtTime(3400, at + seconds * 0.55)
  band.frequency.exponentialRampToValueAtTime(1200, at + seconds)
  band.Q.value = 0.8
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.075, at + seconds * 0.18)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  source.connect(band)
  band.connect(gain)
  gain.connect(ctx.destination)
  source.start(at)
}

/** The crate landing: a soft low thump, no click, gone in a third of a second. */
export function crateLand(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const low = ctx.createBiquadFilter()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(96, at)
  osc.frequency.exponentialRampToValueAtTime(44, at + 0.26)
  low.type = 'lowpass'
  low.frequency.value = 240
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.22, at + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3)
  osc.connect(low)
  low.connect(gain)
  gain.connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.32)
}

/** Two teeth letting go, 60 ms apart, then the metal stop. */
export function zipClick(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const buffer = fabricNoise(ctx)
  toothChatter(ctx, buffer, 1, 0.06)
  window.setTimeout(() => toothChatter(ctx, buffer, 0.82, 0.075), 62)
  window.setTimeout(() => toothChatter(ctx, buffer, 0.7, 0.05), 120)
}

/** The magnetic snap of a card meeting its slot: a dry click with a body under it. */
export function magneticSnap(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  toothChatter(ctx, fabricNoise(ctx), 1.25, 0.05)
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(220, at)
  osc.frequency.exponentialRampToValueAtTime(96, at + 0.1)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.09, at + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.16)
}

/** The vault arriving: one low swell that feels like air moving, not a drum. */
export function vaultThump(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const low = ctx.createBiquadFilter()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(72, at)
  osc.frequency.exponentialRampToValueAtTime(38, at + 0.55)
  low.type = 'lowpass'
  low.frequency.value = 180
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.16, at + 0.06)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.7)
  osc.connect(low)
  low.connect(gain)
  gain.connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.72)
}

/** A metal catch settling, higher and drier than the zip. */
export function metalClack(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const buffer = fabricNoise(ctx)
  toothChatter(ctx, buffer, 1.6, 0.05)
  window.setTimeout(() => toothChatter(ctx, buffer, 1.15, 0.04), 44)
}

/** A crystal chime: six koto notes up the yo scale, wide and clean. */
export function crystalChime(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  const room = ctx.createGain()
  room.gain.value = 0.42
  room.connect(ctx.destination)
  const delay = ctx.createDelay(0.8)
  delay.delayTime.value = 0.22
  const tail = ctx.createGain()
  tail.gain.value = 0.34
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 4200
  delay.connect(tone)
  tone.connect(tail)
  tail.connect(delay)
  delay.connect(room)
  room.connect(delay)
  ;[0, 2, 3, 4, 5, 6].forEach((step, index) => {
    koto(ctx, YO[step % YO.length] * 2, at + index * 0.075, 0.11, 1.1, room)
  })
}


/* --- The opening film: one short cue per beat, nothing that loops --------- */

/** Power reaching the LED panel: two dry relays, then a warm hum. */
export function ledStartup(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  toothChatter(ctx, fabricNoise(ctx), 1.9, 0.035)
  ;[0, 0.07].forEach((offset, index) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(index === 0 ? 1180 : 880, at + offset)
    gain.gain.setValueAtTime(0.0001, at + offset)
    gain.gain.exponentialRampToValueAtTime(0.045, at + offset + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + offset + 0.05)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(at + offset)
    osc.stop(at + offset + 0.06)
  })
  const hum = ctx.createOscillator()
  const humGain = ctx.createGain()
  const low = ctx.createBiquadFilter()
  hum.type = 'sine'
  hum.frequency.value = 132
  low.type = 'lowpass'
  low.frequency.value = 420
  humGain.gain.setValueAtTime(0.0001, at)
  humGain.gain.exponentialRampToValueAtTime(0.03, at + 0.3)
  humGain.gain.exponentialRampToValueAtTime(0.0001, at + 1.1)
  hum.connect(low)
  low.connect(humGain)
  humGain.connect(ctx.destination)
  hum.start(at)
  hum.stop(at + 1.2)
}

/** A screenshot sliding in: paper, but a shorter breath than a flutter. */
export function paperSlide(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const seconds = 0.34
  const at = ctx.currentTime
  const frames = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let brown = 0
  for (let i = 0; i < frames; i += 1) {
    const white = Math.random() * 2 - 1
    brown = (brown + 0.04 * white) / 1.04
    const swell = Math.sin((i / frames) * Math.PI) ** 0.8
    data[i] = (brown * 1.8 + white * 0.32) * swell
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.setValueAtTime(1500, at)
  band.frequency.exponentialRampToValueAtTime(4200, at + seconds)
  band.Q.value = 0.7
  const gain = ctx.createGain()
  gain.gain.value = 0.06
  source.connect(band)
  band.connect(gain)
  gain.connect(ctx.destination)
  source.start(at)
}

/** The scanning beam: a thin rising whistle with a dry tick under it. */
export function scanBeam(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const band = ctx.createBiquadFilter()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(760, at)
  osc.frequency.exponentialRampToValueAtTime(2400, at + 0.42)
  osc.frequency.exponentialRampToValueAtTime(1100, at + 0.66)
  band.type = 'bandpass'
  band.frequency.value = 1800
  band.Q.value = 1.4
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.05, at + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.7)
  osc.connect(band)
  band.connect(gain)
  gain.connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.72)
}

/** A card meeting the crate: a wooden tick, a soft body, nothing sharp. */
export function cardLand(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  toothChatter(ctx, fabricNoise(ctx), 0.95, 0.055)
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const low = ctx.createBiquadFilter()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(180, at)
  osc.frequency.exponentialRampToValueAtTime(74, at + 0.18)
  low.type = 'lowpass'
  low.frequency.value = 320
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.13, at + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22)
  osc.connect(low)
  low.connect(gain)
  gain.connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 0.24)
}

/** Lids shutting: two metal catches and a body that settles. */
export function mechanicalClose(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const buffer = fabricNoise(ctx)
  toothChatter(ctx, buffer, 1.35, 0.05)
  window.setTimeout(() => toothChatter(ctx, buffer, 0.8, 0.06), 58)
  cardLand()
}

/** The golden sweep: air moving over the lid, no melody. */
export function goldenSweep(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const seconds = 0.8
  const at = ctx.currentTime
  const frames = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < frames; i += 1) {
    const white = Math.random() * 2 - 1
    const swell = Math.sin((i / frames) * Math.PI) ** 1.4
    data[i] = white * swell * 0.5
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const high = ctx.createBiquadFilter()
  high.type = 'highpass'
  high.frequency.setValueAtTime(2600, at)
  high.frequency.exponentialRampToValueAtTime(7200, at + seconds)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(0.035, at + seconds * 0.5)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  source.connect(high)
  high.connect(gain)
  gain.connect(ctx.destination)
  source.start(at)
}

/** The mark arriving: one clean koto chord, left to ring, then nothing. */
export function logoReveal(): void {
  if (!senses.sound) return
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime
  const room = ctx.createGain()
  room.gain.value = 0.36
  room.connect(ctx.destination)
  const delay = ctx.createDelay(0.9)
  delay.delayTime.value = 0.24
  const tail = ctx.createGain()
  tail.gain.value = 0.28
  delay.connect(room)
  room.connect(delay)
  ;[0, 2, 4].forEach((step, index) => {
    koto(ctx, YO[step] * 2, at + index * 0.02, 0.13, 1.6, room)
  })
}
