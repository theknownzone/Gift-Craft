import type { GiftCard } from '../types'
import type { CratoExpression, CratoTone } from './crato.ts'
import { cratoLabel, cratoTone } from './crato.ts'

/**
 * The LED face is driven by what the app is doing, never by a timer pretending
 * something happened. Events come from real steps (a file picked, the reader
 * actually running, a save that resolved), and each one carries a priority so
 * an error is not wiped by an idle mood. A hold only clears the event that
 * scheduled it: an older timeout can never overwrite a newer event.
 */

export type MascotEvent =
  | { type: 'file-picked' }
  | { type: 'scan-start' }
  | { type: 'detected'; count: number }
  | { type: 'uncertain' }
  | { type: 'duplicate' }
  | { type: 'saved'; count?: number }
  | { type: 'failed' }
  | { type: 'used' }
  | { type: 'undo' }
  | { type: 'cleared' }

type EventSpec = {
  expression: CratoExpression
  priority: number
  hold: number
  count?: number
  label?: string
}

export type MascotMood = {
  expression: CratoExpression
  tone: CratoTone
  label: string
  count?: number
}

export type MascotState = {
  base: MascotMood
  active: (MascotMood & { priority: number; until: number; seq: number }) | null
  seq: number
}

export const BASE_MOOD: MascotMood = {
  expression: 'idle',
  tone: cratoTone('idle'),
  label: cratoLabel('idle'),
}

function mood(expression: CratoExpression, count?: number, label?: string): MascotMood {
  return {
    expression,
    tone: cratoTone(expression),
    label: label ?? cratoLabel(expression),
    ...(count && count > 0 ? { count } : {}),
  }
}

/** Priorities: errors first, then live work, then confirmations, then idle. */
export function specFor(event: MascotEvent): EventSpec {
  switch (event.type) {
    case 'failed':
      return { expression: 'failed', priority: 100, hold: 5200 }
    case 'duplicate':
      return { expression: 'duplicate', priority: 90, hold: 4200 }
    case 'uncertain':
      return { expression: 'question', priority: 80, hold: 5200 }
    case 'scan-start':
      return { expression: 'scanning', priority: 70, hold: 20_000 }
    case 'detected':
      // Found is not saved: the face is excited about the count it can see and
      // says nothing about a commit that has not happened yet.
      return {
        expression: 'excited',
        priority: 60,
        hold: 3600,
        count: event.count,
        label: event.count === 1 ? '1 voucher found' : `${event.count} vouchers found`,
      }
    case 'saved':
      return {
        expression: 'saved',
        priority: 66,
        hold: 2800,
        ...(event.count ? { count: event.count } : {}),
      }
    case 'used':
      return { expression: 'celebrate', priority: 66, hold: 4200 }
    case 'undo':
      return { expression: 'wink', priority: 45, hold: 2200 }
    case 'file-picked':
      return { expression: 'curious', priority: 40, hold: 6000 }
    case 'cleared':
      return { expression: 'idle', priority: 10, hold: 0 }
    default:
      return { expression: 'idle', priority: 0, hold: 0 }
  }
}

export function reduceMascot(state: MascotState, event: MascotEvent, now: number): MascotState {
  const spec = specFor(event)
  const live = state.active && state.active.until > now ? state.active : null
  if (live && live.priority > spec.priority) return state
  const seq = state.seq + 1
  if (!spec.hold) {
    return { ...state, active: null, seq }
  }
  return {
    ...state,
    seq,
    active: {
      ...mood(spec.expression, spec.count, spec.label),
      priority: spec.priority,
      until: now + spec.hold,
      seq,
    },
  }
}

/**
 * Called when a hold runs out. The sequence check is the stale guard: if a
 * newer event has landed since the timer was set, the timer does nothing.
 */
export function expireMascot(state: MascotState, seq: number, now: number): MascotState {
  const active = state.active
  if (!active || active.seq !== seq || active.until > now) return state
  return { ...state, active: null }
}

export function viewOf(state: MascotState): MascotMood & { seq: number } {
  if (state.active) return { ...state.active, seq: state.active.seq }
  return { ...state.base, seq: state.seq }
}

/** Days between an ISO date and "today", without touching the clock twice. */
export function daysFromToday(iso: string, today: Date): number {
  const target = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(target.getTime())) return Number.POSITIVE_INFINITY
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target.getTime() - start.getTime()) / 86_400_000)
}

/**
 * The wallet's own mood, used whenever no operation is running. It is derived
 * from the saved cards: expiring today worries, a quiet week is a calm smile,
 * an empty wallet is drawn empty and a spent-out one gets the celebration.
 */
export function walletBase(cards: GiftCard[], today: Date = new Date()): MascotMood {
  if (cards.length === 0) return mood('empty')
  const live = cards.filter(
    (card) => card.status === 'active' && card.value > 0 && daysFromToday(card.expiry, today) >= 0,
  )
  if (live.length === 0) {
    const spent = cards.some((card) => card.status === 'used')
    return spent ? mood('celebrate') : mood('empty')
  }
  const dueToday = live.some((card) => daysFromToday(card.expiry, today) === 0)
  if (dueToday) return mood('expiring')
  const soonest = live.reduce(
    (soon, card) => Math.min(soon, daysFromToday(card.expiry, today)),
    Number.POSITIVE_INFINITY,
  )
  if (soonest <= 2) return mood('expiring')
  return mood('idle')
}

export function weekMood(cards: GiftCard[], today: Date = new Date()): CratoExpression {
  const live = cards.filter(
    (card) => card.status === 'active' && card.value > 0 && daysFromToday(card.expiry, today) >= 0,
  )
  if (live.length === 0) return 'empty'
  const soonest = live.reduce(
    (soon, card) => Math.min(soon, daysFromToday(card.expiry, today)),
    Number.POSITIVE_INFINITY,
  )
  if (soonest === 0) return 'expiring'
  if (soonest <= 2) return 'expiring'
  if (soonest > 6) return 'idle'
  return 'curious'
}

type Listener = () => void

export class MascotController {
  private state: MascotState
  private listeners = new Set<Listener>()
  private timer: ReturnType<typeof setTimeout> | null = null
  /** useSyncExternalStore needs one stable object per state, not a fresh one. */
  private snapshot: MascotMood & { seq: number }

  constructor(base: MascotMood = BASE_MOOD) {
    this.state = { base, active: null, seq: 0 }
    this.snapshot = viewOf(this.state)
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot = (): MascotMood & { seq: number } => this.snapshot

  setBase(base: MascotMood): void {
    if (
      this.state.base.expression === base.expression &&
      this.state.base.count === base.count &&
      this.state.base.label === base.label
    ) {
      return
    }
    this.state = { ...this.state, base }
    this.commit()
  }

  emit(event: MascotEvent, now: number = Date.now()): void {
    this.state = reduceMascot(this.state, event, now)
    this.commit()
    const active = this.state.active
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
    if (!active) return
    const seq = active.seq
    const wait = Math.max(0, active.until - now)
    this.timer = setTimeout(() => {
      this.timer = null
      const next = expireMascot(this.state, seq, Date.now())
      if (next !== this.state) {
        this.state = next
        this.commit()
      }
    }, wait + 30)
  }

  private commit(): void {
    const previous = this.snapshot
    const next = viewOf(this.state)
    if (
      previous.expression === next.expression &&
      previous.count === next.count &&
      previous.label === next.label &&
      previous.tone === next.tone
    ) {
      return
    }
    this.snapshot = next
    this.listeners.forEach((listener) => listener())
  }
}

/** One controller for the app: every screen reads the same face. */
export const mascot = new MascotController()

export function mascotEvent(event: MascotEvent): void {
  mascot.emit(event)
}
