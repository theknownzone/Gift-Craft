import { clips } from './soundMap.ts'

export type Cue = keyof typeof clips
const STORAGE_KEY = 'card-crate.senses.v1'

const HAPTICS: Record<Cue, number | number[]> = {
  tab: 6, slide: 6, close: 6, lock: 6, unlock: [12, 36, 20], snap: 8, zip: 6,
  filter: 5, switch: 7, folder: 6, swipe: 5,
  tap: 8,
  tick: 6,
  success: [12, 36, 20],
  error: [26, 56, 26],
  copy: [10, 26, 10],
  open: [6, 18, 6],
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
  const wasOn = senses.sound
  senses = { ...senses, ...patch }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(senses))
  } catch {
    // Private mode: the choice holds for this visit only.
  }
  if (!senses.sound) silence()
  else { preload(); if (!wasOn) sound('switch') }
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

// Decode once off the interaction path. Audio is optional, even in a WebView
// without Web Audio or while an offline installation is still populating.
let bank: AudioBuffer | undefined
let pending = false
let retryAfter = 0
function preload() {
  if (bank || pending || Date.now() < retryAfter || typeof window === 'undefined') return
  pending = true
  void (async () => {
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'crate-sfx-v2.wav')
      if (!response.ok) throw Error('No audio')
      const decoder = new OfflineAudioContext(1, 1, 44100)
      bank = await decoder.decodeAudioData(await response.arrayBuffer())
    } catch {
      retryAfter = Date.now() + 15000
    } finally {
      pending = false
    }
  })()
}

function activate() {
  if (!senses.sound || typeof window === 'undefined' || document.hidden) return
  preload()
  try {
    if (!audio || audio.state === 'closed') {
      audio = new AudioContext({ latencyHint: 'interactive' })
    }
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    return audio
  } catch { return }
}

const playing = new Set<AudioBufferSourceNode>()
const times = new Map<Cue, number>()
let zipRun: { source: AudioBufferSourceNode; gain: GainNode } | undefined
let moved = 0

function silence() {
  zipRun = undefined
  for (const source of playing) {
    try { source.stop() } catch { /* already ended */ }
  }
  playing.clear()
  times.clear()
}

if (typeof document !== 'undefined') {
  for (const event of ['pointerdown', 'keydown', 'touchend']) {
    document.addEventListener(event, activate, { capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence()
  })
}

function play(cue: Cue) {
  const ctx = activate()
  if (!ctx || !bank || playing.size >= 6) return
  const now = performance.now()
  const gap = cue === 'success' || cue === 'error' ? 350 : cue === 'zip' ? 0 : 55
  if (now - (times.get(cue) ?? -Infinity) < gap) return
  // A save or delete already supplies the sound for dismissing its sheet.
  if (cue === 'close' && (['success','tick','tap','error'] as Cue[]).some(
    key => now - (times.get(key) ?? -Infinity) < 180)) return
  times.set(cue, now)
  const [frame, count] = clips[cue]
  const source = ctx.createBufferSource()
  source.buffer = bank
  const gain = ctx.createGain()
  source.connect(gain)
  gain.connect(ctx.destination)
  source.onended = () => {
    playing.delete(source)
    source.disconnect()
    gain.disconnect()
  }
  if (cue === 'zip') {
    gain.gain.value = 0
    source.loop = true
    source.loopStart = frame / 44100
    source.loopEnd = (frame + count) / 44100
    source.start(0, source.loopStart)
  } else {
    source.start(0, frame / 44100, count / 44100)
  }
  playing.add(source)
  return { source, gain }
}

export function sound(cue: Exclude<Cue, 'zip'>) {
  try { play(cue) } catch { /* Never block a UI action on audio. */ }
}

export function feedback(cue: Exclude<Cue, 'zip'>) {
  if (cue === 'tick') {
    const now = Date.now()
    if (now - lastAt < 90) return
    lastAt = now
  }
  haptic(cue)
  sound(cue)
}

export function zipStart() {
  moved = 0
  haptic('tick')
  try { zipRun ??= play('zip') } catch { /* muted */ }
}

export function zipMove(distance: number, elapsed: number) {
  const step = Math.abs(distance)
  if (!step) return
  moved += step
  if (moved > 56) { moved = 0; haptic('tick') }
  if (!zipRun || !audio) return
  const speed = Math.min(1, step / Math.max(8, elapsed))
  const t = audio.currentTime
  zipRun.source.playbackRate.setTargetAtTime(.64 + speed * .78, t, .023)
  const level = zipRun.gain.gain
  level.cancelScheduledValues(t)
  level.setTargetAtTime(Math.min(.92, speed * 2.4), t, .009)
  level.setTargetAtTime(0, t + .055, .014)
}

export function zipHold() {
  if (!audio || !zipRun) return
  zipRun.gain.gain.cancelScheduledValues(audio.currentTime)
  zipRun.gain.gain.setTargetAtTime(0, audio.currentTime, .01)
}

export function zipStop() {
  if (!zipRun || !audio) return
  zipHold()
  zipRun.source.stop(audio.currentTime + .055)
  zipRun = undefined
}

export function zipFinish() {
  zipStop()
  sound('snap')
}
