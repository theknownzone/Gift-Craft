import type { GiftCard } from '../types'
import { daysUntil } from './cards.ts'

/**
 * A shelf query: free words plus the filters people actually ask for at the
 * counter ("what is expiring this week", "what is still worth 500 or more").
 * Everything is optional; an empty query matches every card.
 */
export type Query = {
  text: string
  minValue?: number
  maxValue?: number
  minValueExclusive?: boolean
  maxValueExclusive?: boolean
  minDays?: number
  maxDays?: number
  minDaysExclusive?: boolean
  maxDaysExclusive?: boolean
  pin?: 'yes' | 'no'
  store?: string
}

const VALUE = /^value(>=|<=|>|<|=)₹?(?:rs\.?)?([0-9][0-9,]*)$/i
const DAYS = /^exp(?:iry)?(>=|<=|>|<|=)(-?[0-9]+)$/i
const PIN = /^(has|no)[:=]pin$/i
const PIN_FLAG = /^pin[:=](yes|no|true|false|1|0)$/i
const STORE = /^(?:store|brand)[:=](.+)$/i

function toNumber(raw: string): number {
  return Number(raw.replace(/,/g, ''))
}

function applyCompare(
  query: Query,
  operator: string,
  limit: number,
  low: 'minValue' | 'minDays',
  high: 'maxValue' | 'maxDays',
  lowExclusive: 'minValueExclusive' | 'minDaysExclusive',
  highExclusive: 'maxValueExclusive' | 'maxDaysExclusive',
) {
  if (operator === '>' || operator === '>=') {
    query[low] = limit
    query[lowExclusive] = operator === '>'
  } else if (operator === '<' || operator === '<=') {
    query[high] = limit
    query[highExclusive] = operator === '<'
  } else {
    query[low] = limit
    query[high] = limit
    query[lowExclusive] = false
    query[highExclusive] = false
  }
}

export function parseQuery(raw: string): Query {
  const query: Query = { text: '' }
  const words: string[] = []

  for (const token of raw.trim().split(/\s+/)) {
    if (!token) continue

    const value = VALUE.exec(token)
    if (value) {
      applyCompare(
        query,
        value[1],
        toNumber(value[2]),
        'minValue',
        'maxValue',
        'minValueExclusive',
        'maxValueExclusive',
      )
      continue
    }

    const days = DAYS.exec(token)
    if (days) {
      applyCompare(
        query,
        days[1],
        Number(days[2]),
        'minDays',
        'maxDays',
        'minDaysExclusive',
        'maxDaysExclusive',
      )
      continue
    }

    const pin = PIN.exec(token)
    if (pin) {
      query.pin = pin[1].toLowerCase() === 'has' ? 'yes' : 'no'
      continue
    }

    const pinFlag = PIN_FLAG.exec(token)
    if (pinFlag) {
      const on = /^(yes|true|1)$/i.test(pinFlag[1])
      query.pin = on ? 'yes' : 'no'
      continue
    }

    const store = STORE.exec(token)
    if (store) {
      query.store = store[1].toLowerCase()
      continue
    }

    words.push(token)
  }

  query.text = words.join(' ').toLowerCase()
  return query
}

export function isEmptyQuery(query: Query): boolean {
  return (
    !query.text &&
    query.minValue === undefined &&
    query.maxValue === undefined &&
    query.minDays === undefined &&
    query.maxDays === undefined &&
    query.pin === undefined &&
    query.store === undefined
  )
}

function haystack(card: GiftCard): string {
  return [card.brand, card.code, card.pin, card.note, card.receivedFrom, card.occasion, ...(card.tags ?? [])]
    .join(' ')
    .toLowerCase()
}

function belowMin(current: number, limit: number, exclusive?: boolean): boolean {
  return exclusive ? current <= limit : current < limit
}

function aboveMax(current: number, limit: number, exclusive?: boolean): boolean {
  return exclusive ? current >= limit : current > limit
}

export function cardMatches(card: GiftCard, query: Query): boolean {
  if (query.minValue !== undefined && belowMin(card.value, query.minValue, query.minValueExclusive)) {
    return false
  }
  if (query.maxValue !== undefined && aboveMax(card.value, query.maxValue, query.maxValueExclusive)) {
    return false
  }

  if (query.minDays !== undefined || query.maxDays !== undefined) {
    // Undated cards have no day count to compare, so a day filter drops them.
    if (!card.expiry) return false
    const days = daysUntil(card.expiry)
    if (!Number.isFinite(days)) return false
    if (query.minDays !== undefined && belowMin(days, query.minDays, query.minDaysExclusive)) return false
    if (query.maxDays !== undefined && aboveMax(days, query.maxDays, query.maxDaysExclusive)) return false
  }

  if (query.pin === 'yes' && !card.pin) return false
  if (query.pin === 'no' && card.pin) return false

  if (query.store && !`${card.brand} ${card.receivedFrom ?? ''}`.toLowerCase().includes(query.store)) return false

  if (query.text && !haystack(card).includes(query.text)) return false
  return true
}
