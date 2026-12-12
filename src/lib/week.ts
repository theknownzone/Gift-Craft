import type { GiftCard } from '../types.ts'
import { daysUntil } from './cards.ts'
import { totals } from './insights.ts'
import { usableNow } from './nextVoucher.ts'

export type WeekDay = {
  /** Local calendar day, `YYYY-MM-DD`. */
  key: string
  date: number
  /** 0 = Sunday. */
  weekday: number
  cards: GiftCard[]
  value: number
  today: boolean
}

export type WeekAhead = {
  days: WeekDay[]
  /** Live vouchers expiring in the next seven days. */
  due: number
  /** Their combined balance. */
  dueBalance: number
  /** What is spendable right now — the denominator, never "every card not used". */
  usableBalance: number
  /** dueBalance / usableBalance, clamped to 1 for the meter. */
  share: number
}

const DAY_MS = 86_400_000

function startOfDay(at: Date): number {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime()
}

export function isoOf(at: Date): string {
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(
    at.getDate(),
  ).padStart(2, '0')}`
}

/**
 * The next seven days of expiries, measured against money that is actually
 * spendable.
 *
 * Only `usableNow` vouchers count on either side of the ratio: lapsed, spent
 * and archived balances are not money the week can rescue, so they must not
 * inflate the denominator the bar is drawn against. Archiving lands in
 * `totals().archived` and leaves `outstanding` alone, which is why the week,
 * Home's headline and the shelf all quote the same figure.
 */
export function weekAhead(cards: GiftCard[], from: Date = new Date()): WeekAhead {
  const today = startOfDay(from)
  const live = cards.filter(usableNow)
  const due = live.filter((card) => {
    const days = daysUntil(card.expiry)
    return days >= 0 && days < 7
  })

  const days: WeekDay[] = Array.from({ length: 7 }, (_, index) => {
    const at = new Date(today + index * DAY_MS)
    const key = isoOf(at)
    const onDay = due
      .filter((card) => card.expiry.slice(0, 10) === key)
      .sort((a, b) => b.value - a.value)
    return {
      key,
      date: at.getDate(),
      weekday: at.getDay(),
      cards: onDay,
      value: onDay.reduce((total, card) => total + card.value, 0),
      today: index === 0,
    }
  })

  const dueBalance = due.reduce((total, card) => total + card.value, 0)
  const usableBalance = totals(cards).outstanding

  return {
    days,
    due: due.length,
    dueBalance,
    usableBalance,
    share: usableBalance > 0 ? Math.min(1, dueBalance / usableBalance) : 0,
  }
}
