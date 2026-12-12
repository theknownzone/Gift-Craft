import type { GiftCard } from '../types.ts'

export type StoreGroup = { store: string; cards: GiftCard[] }

/**
 * One entry per shop, biggest shelf first. A vault with a hundred cards from the
 * same store still reads as one group with a count, not a hundred loose tiles.
 */
export function groupByStore(cards: GiftCard[]): StoreGroup[] {
  const groups = new Map<string, GiftCard[]>()
  for (const card of cards) {
    const store = card.brand.trim() || 'Unknown store'
    const list = groups.get(store)
    if (list) list.push(card)
    else groups.set(store, [card])
  }
  return [...groups.entries()]
    .map(([store, list]) => ({ store, cards: list }))
    .sort((a, b) => b.cards.length - a.cards.length || a.store.localeCompare(b.store))
}

/** The slice drawn now, plus how many are still waiting behind "show more". */
export function pageOf(cards: GiftCard[], count: number): { shown: GiftCard[]; hidden: number } {
  const size = Math.max(1, Math.floor(count))
  return { shown: cards.slice(0, size), hidden: Math.max(0, cards.length - size) }
}

export type DateGroup = { key: string; label: string; cards: GiftCard[] }

const DAY = 86_400_000

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function whenOf(card: GiftCard): Date {
  const at = new Date(card.addedAt)
  return Number.isNaN(at.getTime()) ? new Date(0) : at
}

/**
 * The vault grouped the way a phone groups its camera roll: today, yesterday,
 * the last week, the last month, then one group per month. Everything inside a
 * group is newest first, so a fresh scan always lands at the top.
 */
export function groupByDate(cards: GiftCard[], now: Date = new Date()): DateGroup[] {
  const today = startOfDay(now)
  const groups = new Map<string, { label: string; rank: number; cards: GiftCard[] }>()

  for (const card of cards) {
    const at = whenOf(card)
    const back = Math.round((today - startOfDay(at)) / DAY)
    let key: string
    let label: string
    let rank: number
    if (back <= 0) {
      key = 'today'
      label = 'Today'
      rank = 0
    } else if (back === 1) {
      key = 'yesterday'
      label = 'Yesterday'
      rank = 1
    } else if (back < 7) {
      key = 'week'
      label = 'Earlier this week'
      rank = 2
    } else if (back < 31) {
      key = 'month'
      label = 'Earlier this month'
      rank = 3
    } else {
      const month = new Date(at.getFullYear(), at.getMonth(), 2)
      key = `${at.getFullYear()}-${at.getMonth()}`
      label = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(month)
      const monthsBack =
        now.getFullYear() * 12 + now.getMonth() - (at.getFullYear() * 12 + at.getMonth())
      rank = 4 + Math.max(0, monthsBack)
    }
    const group = groups.get(key)
    if (group) group.cards.push(card)
    else groups.set(key, { label, rank, cards: [card] })
  }

  return [...groups.entries()]
    .map(([key, group]) => ({ key, label: group.label, rank: group.rank, cards: group.cards }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ key, label, cards: list }) => ({
      key,
      label,
      cards: [...list].sort((a, b) => whenOf(b).getTime() - whenOf(a).getTime()),
    }))
}

/** "Added today, 4:12 pm" — short enough for a drawer row. */
export function addedLabel(iso: string, now: Date = new Date()): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return 'Added on an unknown date'
  const back = Math.round((startOfDay(now) - startOfDay(at)) / DAY)
  const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(at)
  if (back <= 0) return `Added today, ${time}`
  if (back === 1) return `Added yesterday, ${time}`
  const date = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  return `Added ${date.format(at)}, ${time}`
}

/** The time of day alone, for a tile that already shows its day group. */
export function addedTime(iso: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(at)
}

/**
 * Pinned cards come first without disturbing the order the caller chose for
 * everything else, so "soonest first" still reads correctly inside each half.
 */
export function pinnedFirst(cards: GiftCard[]): GiftCard[] {
  const pinned = cards.filter((card) => card.pinned)
  const rest = cards.filter((card) => !card.pinned)
  return pinned.length === 0 ? cards : [...pinned, ...rest]
}
