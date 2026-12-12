import test from 'node:test'
import assert from 'node:assert/strict'
import { cardsToIcs, escapeIcsText, foldIcsLine } from '../src/lib/calendar.ts'
import type { GiftCard } from '../src/types.ts'

const NOW = new Date(2027, 0, 10, 12, 0, 0)

function card(overrides: Partial<GiftCard> = {}): GiftCard {
  return {
    id: 'c1',
    brand: 'Amazon',
    code: 'CODE1',
    pin: '1234',
    value: 500,
    originalValue: 500,
    expiry: '2027-03-31',
    category: 'Shopping',
    note: '',
    image: null,
    status: 'active',
    addedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  }
}

function events(ics: string): string[] {
  return ics.split('BEGIN:VEVENT').slice(1)
}

test('the calendar file has the required envelope and one event per live card', () => {
  const ics = cardsToIcs([card(), card({ id: 'c2', brand: 'Swiggy' })], NOW)
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'))
  assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'))
  assert.equal(events(ics).length, 2)
})

test('an all-day event covers expiry day and the day after, with a two-day alarm', () => {
  const [event] = events(cardsToIcs([card()], NOW))
  assert.ok(event.includes('DTSTART;VALUE=DATE:20270331'))
  assert.ok(event.includes('DTEND;VALUE=DATE:20270401'))
  assert.ok(event.includes('TRIGGER:-P2D'))
  assert.ok(event.includes('SUMMARY:Amazon gift card expires'))
})

test('used, emptied and expired cards are not put on the calendar', () => {
  const ics = cardsToIcs(
    [
      card({ id: 'used', status: 'used' }),
      card({ id: 'empty', value: 0 }),
      card({ id: 'expired', expiry: '2027-01-01' }),
    ],
    NOW,
  )
  assert.equal(events(ics).length, 0)
})

test('codes and PINs never reach the calendar', () => {
  const ics = cardsToIcs([card()], NOW)
  assert.ok(!ics.includes('CODE1'))
  assert.ok(!ics.includes('1234'))
})

test('commas, semicolons and newlines in brand names are escaped', () => {
  const [event] = events(cardsToIcs([card({ brand: 'Food; Fun, Inc' })], NOW))
  assert.ok(event.includes('SUMMARY:Food\\; Fun\\, Inc gift card expires'))
  assert.equal(escapeIcsText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne')
})

test('long lines fold with a leading space and stay within 75 octets', () => {
  const long = `SUMMARY:${'x'.repeat(200)}`
  const folded = foldIcsLine(long)
  const lines = folded.split('\r\n')
  assert.ok(lines.length > 1)
  assert.ok(lines.slice(1).every((line) => line.startsWith(' ')))
  const encoder = new TextEncoder()
  assert.ok(lines.every((line) => encoder.encode(line).length <= 75))
})

test('events are sorted by the expiry they warn about', () => {
  const ics = cardsToIcs(
    [
      card({ id: 'late', expiry: '2027-05-01' }),
      card({ id: 'early', expiry: '2027-02-01' }),
    ],
    NOW,
  )
  const starts = ics
    .split('\r\n')
    .filter((line) => line.startsWith('DTSTART'))
    .map((line) => line.split(':')[1])
  assert.deepEqual(starts, ['20270201', '20270501'])
})
