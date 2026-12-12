import type { GiftCard } from '../types.ts'
import { daysUntil, money } from './cards.ts'
import { spendsOf } from './spend.ts'

export type ActivityKind = 'spend' | 'added' | 'expiring'

export type ActivityItem = {
  id: string
  kind: ActivityKind
  title: string
  at: string
  brand?: string
  amount?: number
  days?: number
}

function when(iso: string): number {
  const time = Date.parse(iso)
  return Number.isNaN(time) ? 0 : time
}

/**
 * The strip under the countdown: cards about to run out first (soonest on top),
 * then the newest money logged off a card and the newest cards added. Expiring
 * lines are ranked by how little time is left, not by their date, so a card
 * dying tomorrow never sits below one dying next month.
 */
export function recentActivity(cards: GiftCard[], limit = 4): ActivityItem[] {
  const rows: { item: ActivityItem; rank: number }[] = []
  for (const card of cards) {
    if (card.addedAt) {
      rows.push({
        item: { id: `added-${card.id}`, kind: 'added', title: `${card.brand} added`, at: card.addedAt, brand: card.brand },
        rank: -when(card.addedAt),
      })
    }
    for (const spend of spendsOf(card)) {
      rows.push({
        item: {
          id: `spend-${spend.id}`,
          kind: 'spend',
          title: `${money(spend.amount)} spent on ${card.brand}`,
          at: spend.at,
          brand: card.brand,
          amount: spend.amount,
        },
        rank: -when(spend.at),
      })
    }
    if (card.status === 'active') {
      const days = daysUntil(card.expiry)
      if (days >= 0 && days <= 14) {
        rows.push({
          item: {
            id: `expiring-${card.id}`,
            kind: 'expiring',
            title:
              days === 0
                ? `${card.brand} expires today`
                : `${card.brand} expires in ${days} ${days === 1 ? 'day' : 'days'}`,
            at: `${card.expiry}T23:59:00`,
            brand: card.brand,
            days,
          },
          rank: -1e15 + days,
        })
      }
    }
  }
  return rows
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map((row) => row.item)
}
