import type { GiftCard } from '../types.ts'
import { daysUntil } from './cards.ts'

/**
 * One number for "how well is this vault looked after", built only from what a
 * card already knows: money about to lapse, cards already past their date, and
 * live cards with no date at all. Used cards are history, not risk.
 */
export type HealthTone = 'good' | 'ok' | 'warn' | 'bad'

export type VaultHealth = {
  score: number
  label: string
  tone: HealthTone
  /** Balance on live cards that expire within a week. */
  atRisk: number
  atRiskCards: number
  /** Balance still sitting on cards whose date has already passed. */
  lost: number
  lostCards: number
  /** Live cards with a balance but no expiry date saved. */
  undated: number
  liveBalance: number
  liveCards: number
}

const WEEK = 7

function sum(cards: GiftCard[]): number {
  return cards.reduce((total, card) => total + card.value, 0)
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function describe(score: number): { label: string; tone: HealthTone } {
  if (score >= 90) return { label: 'In great shape', tone: 'good' }
  if (score >= 70) return { label: 'Mostly tidy', tone: 'ok' }
  if (score >= 45) return { label: 'Some money at risk', tone: 'warn' }
  return { label: 'Act now', tone: 'bad' }
}

export function vaultHealth(cards: GiftCard[]): VaultHealth {
  const live = cards.filter((card) => card.status === 'active' && card.value > 0)
  const liveBalance = sum(live)
  const soon = live.filter((card) => {
    const days = daysUntil(card.expiry)
    return days >= 0 && days <= WEEK
  })
  const lost = live.filter((card) => daysUntil(card.expiry) < 0)
  const undated = live.filter((card) => !card.expiry)
  const atRisk = sum(soon)
  const lostTotal = sum(lost)

  let score = 100
  if (liveBalance > 0) score -= (atRisk / liveBalance) * 55
  if (cards.length > 0) score -= (lost.length / cards.length) * 30
  score -= Math.min(10, undated.length * 5)
  if (live.length === 0) score = 100

  const final = clamp(score)
  const { label, tone } = cards.length === 0 ? { label: 'Nothing to watch yet', tone: 'ok' as const } : describe(final)

  return {
    score: final,
    label,
    tone,
    atRisk,
    atRiskCards: soon.length,
    lost: lostTotal,
    lostCards: lost.length,
    undated: undated.length,
    liveBalance,
    liveCards: live.length,
  }
}

/** "₹1,200 on 2 cards lapses this week" — the sentence under the score dial. */
export function healthNote(health: VaultHealth): string {
  if (health.liveCards === 0) return 'No live balances yet. Scan a card and the score starts moving.'
  if (health.atRiskCards > 0) {
    const cards = health.atRiskCards === 1 ? '1 card' : `${health.atRiskCards} cards`
    return `Money on ${cards} lapses within a week`
  }
  if (health.lostCards > 0) return 'Nothing lapses this week, but some cards already expired'
  return 'Nothing lapses in the next 7 days'
}
