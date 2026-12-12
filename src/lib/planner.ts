import type { GiftCard } from '../types'
import { daysUntil, makeId } from './cards.ts'

export type Pick = { card: GiftCard; use: number; reason: string }

export type BillPlan = {
  picks: Pick[]
  covered: number
  short: number
  bill: number
}

export type PlanDay = {
  iso: string
  label: string
  weekday: string
  amount: number
  cards: GiftCard[]
}

export type WeekPlan = {
  days: PlanDay[]
  total: number
  overdue: number
  overdueCards: GiftCard[]
  /** Last day of the seven that holds money — the date the heading may quote. */
  lastDueLabel: string
  /** Money that lapses after this week; never folded into the week's rows. */
  beyond: number
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function urgencyReason(card: GiftCard): string {
  const days = daysUntil(card.expiry)
  if (days < 0) return 'already expired'
  if (days === 0) return 'expires today'
  if (days === 1) return 'expires tomorrow'
  return `${days} days left`
}

/**
 * Which card to reach for at the till: soonest expiry first, but a card that
 * alone covers the bill beats two small ones, and only live balance counts.
 */
export function suggestForBill(cards: GiftCard[], bill: number, limit = 3): BillPlan {
  const amount = Math.max(0, Math.round(bill))
  const live = cards
    .filter((card) => card.status === 'active' && card.value > 0 && daysUntil(card.expiry) >= 0)
    .sort((a, b) => {
      const byDays = daysUntil(a.expiry) - daysUntil(b.expiry)
      if (byDays !== 0) return byDays
      const fitsA = a.value >= amount ? 1 : 0
      const fitsB = b.value >= amount ? 1 : 0
      if (fitsA !== fitsB) return fitsB - fitsA
      return b.value - a.value
    })

  const picks: Pick[] = []
  let remaining = amount
  for (const card of live) {
    if (remaining <= 0 || picks.length >= limit) break
    const use = Math.min(card.value, remaining)
    if (use <= 0) continue
    picks.push({ card, use, reason: urgencyReason(card) })
    remaining -= use
  }

  return {
    picks,
    covered: amount - Math.max(0, remaining),
    short: Math.max(0, remaining),
    bill: amount,
  }
}

/**
 * The week ahead, day by day: every card's value lands on the day it lapses,
 * so "spend ₹2,300 by Thursday" is drawn straight from the vault.
 */
export function weeklyPlan(cards: GiftCard[], now = new Date()): WeekPlan {
  const days: PlanDay[] = []
  const overdueCards = cards
    .filter((card) => card.status === 'active' && card.value > 0 && daysUntil(card.expiry) < 0)
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
  const overdue = overdueCards.reduce((sum, card) => sum + card.value, 0)

  for (let offset = 0; offset < 7; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    const month = `${date.getMonth() + 1}`.padStart(2, '0')
    const day = `${date.getDate()}`.padStart(2, '0')
    const iso = `${date.getFullYear()}-${month}-${day}`
    days.push({
      iso,
      label: `${day}/${month}`,
      weekday: offset === 0 ? 'Today' : DAY_LABELS[date.getDay()],
      amount: 0,
      cards: [],
    })
  }

  // Only cards that lapse inside these seven days get a row: anything dated
  // further out belongs to next week, and folding it into today's row is how
  // a heading ends up promising money that lapses a week later.
  let beyond = 0
  for (const card of cards) {
    if (card.status !== 'active' || card.value <= 0) continue
    const left = daysUntil(card.expiry)
    if (left < 0) continue
    const bucket = days.find((entry) => entry.iso === card.expiry.slice(0, 10))
    if (!bucket) {
      beyond += card.value
      continue
    }
    bucket.cards.push(card)
    bucket.amount += card.value
  }

  const lastDue = [...days].reverse().find((entry) => entry.amount > 0)

  return {
    days,
    total: days.reduce((sum, entry) => sum + entry.amount, 0),
    overdue,
    overdueCards,
    lastDueLabel: lastDue ? `${lastDue.weekday} ${lastDue.label}` : '',
    beyond,
  }
}

export type SpendRecord = { id: string; amount: number; note: string; at: string }

export function makeSpend(amount: number, note: string, at = new Date().toISOString()): SpendRecord {
  return {
    id: makeId(),
    amount: Math.max(0, Math.round(amount)),
    note: note.trim(),
    at: at.length === 10 ? `${at}T12:00:00` : at,
  }
}
