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
  silenceSpringAir()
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

type Air = { ctx: AudioContext; master: GainNode; drone: OscillatorNode[]; timer: number; step: number }
let air: Air | null = null
let armed = false

/* The line itself, written out: [scale degree, seconds until the next note].
   A fixed sixteen-note phrase over a fixed rhythm is what makes it hum-able;
   a random walk was just noise that never came back around. */
const PHRASE: [number, number][] = [
  [0, 2.4], [2, 1.9], [3, 3.1], [2, 2.2], [4, 2.8], [3, 1.7], [2, 3.4], [0, 2.6],
  [1, 2.1], [2, 2.9], [4, 2.3], [5, 3.6], [4, 2.0], [3, 2.7], [2, 3.2], [1, 2.4],
]

/** Seconds into the phrase where note `index` starts, for a single seek. */

/** A slow drift: a drone with a wide, breathing filter, and one koto note every
 *  few seconds walking the scale. Quiet enough to live under a conversation. */
export function startSpringAir(): void {
  if (air || !senses.sound) return
  const ctx = context()
  if (!ctx) return
  const master = ctx.createGain()
  master.gain.setValueAtTime(0.0001, ctx.currentTime)
  master.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 4)
  master.connect(ctx.destination)

  const room = ctx.createGain()
  room.gain.value = 0.55
  const delay = ctx.createDelay(1.2)
  delay.delayTime.value = 0.42
  const feedback = ctx.createGain()
  feedback.gain.value = 0.34
  const roomTone = ctx.createBiquadFilter()
  roomTone.type = 'lowpass'
  roomTone.frequency.value = 1900
  room.connect(master)
  delay.connect(roomTone)
  roomTone.connect(feedback)
  feedback.connect(delay)
  delay.connect(room)

  // Drone: a fifth, low and slow, with a filter that opens and closes over 19 s.
  const drone: OscillatorNode[] = []
  const droneGain = ctx.createGain()
  droneGain.gain.value = 0.028
  const droneFilter = ctx.createBiquadFilter()
  droneFilter.type = 'lowpass'
  droneFilter.frequency.value = 640
  const swell = ctx.createOscillator()
  const swellGain = ctx.createGain()
  swell.frequency.value = 0.052
  swellGain.gain.value = 180
  swell.connect(swellGain)
  swellGain.connect(droneFilter.frequency)
  swell.start()
  drone.push(swell)
  for (const freq of [146.83, 220.0, 293.66]) {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    osc.detune.value = freq > 200 ? 3 : -3
    osc.connect(droneFilter)
    osc.start()
    drone.push(osc)
  }
  droneFilter.connect(droneGain)
  droneGain.connect(master)
  droneGain.connect(room)

  const play = () => {
    if (!air) return
    const index = air.step % PHRASE.length
    const [degree, wait] = PHRASE[index]
    koto(air.ctx, YO[degree], air.ctx.currentTime + 0.02, 0.085, 1.5 + wait / 3, room)
    air.step = index + 1
    air.timer = window.setTimeout(play, wait * 1000)
  }
  const timer = window.setTimeout(play, 1200)

  air = { ctx, master, drone, timer, step: 0 }
  document.addEventListener('visibilitychange', onVisibility)
}

function onVisibility(): void {
  if (!air) return
  if (document.hidden) {
    air.master.gain.setTargetAtTime(0.0001, air.ctx.currentTime, 0.4)
    window.clearTimeout(air.timer)
  } else {
    air.master.gain.setTargetAtTime(0.5, air.ctx.currentTime, 1.2)
    const resume = air
    const [degree, wait] = PHRASE[resume.step % PHRASE.length]
    air.timer = window.setTimeout(() => {
      if (!air) return
      koto(air.ctx, YO[degree], air.ctx.currentTime + 0.05, 0.085, 1.5 + wait / 3, air.master)
    }, 1500)
  }
}

export function stopSpringAir(): void {
  if (!air) return
  const run = air
  air = null
  window.clearTimeout(run.timer)
  document.removeEventListener('visibilitychange', onVisibility)
  const at = run.ctx.currentTime
  try {
    run.master.gain.cancelScheduledValues(at)
    run.master.gain.setTargetAtTime(0.0001, at, 0.25)
    for (const osc of run.drone) osc.stop(at + 1.6)
  } catch {
    // Already torn down by the browser.
  }
}

/** Browsers keep audio asleep until a gesture, so wait for the first touch or
 *  key, then let the spring air in. Silent when sound is switched off. */
export function armSpringAir(): void {
  if (armed || typeof window === 'undefined') return
  armed = true
  if (!senses.sound) return
  const begin = () => {
    window.removeEventListener('pointerdown', begin)
    window.removeEventListener('keydown', begin)
    window.setTimeout(() => {
      if (senses.sound) startSpringAir()
    }, 350)
  }
  window.addEventListener('pointerdown', begin, { once: true })
  window.addEventListener('keydown', begin, { once: true })
}

/** Sound switched off mid-visit: the room goes quiet with it. */
export function silenceSpringAir(): void {
  if (!senses.sound) stopSpringAir()
  else if (armed) startSpringAir()
}
