import type { GiftCard } from '../types.ts'
import { formatDate } from './cards.ts'

const encoder = new TextEncoder()

function pad(value: number): string {
  return `${value}`.padStart(2, '0')
}

function dayStamp(iso: string): string {
  return iso.replaceAll('-', '')
}

function nextDayStamp(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  const next = new Date(year, month - 1, day + 1)
  return `${next.getFullYear()}${pad(next.getMonth() + 1)}${pad(next.getDate())}`
}

/** RFC 5545 text: backslash, semicolon, comma and newline carry meaning. */
export function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/** Content lines stay under 75 octets; longer ones fold onto a line starting with a space. */
export function foldIcsLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line
  const parts: string[] = []
  let rest = line
  let first = true
  while (rest.length > 0) {
    const limit = first ? 75 : 74
    let chunk = ''
    for (const char of rest) {
      if (encoder.encode(chunk + char).length > limit) break
      chunk += char
    }
    if (!chunk) chunk = rest[0]
    parts.push(first ? chunk : ` ${chunk}`)
    rest = rest.slice(chunk.length)
    first = false
  }
  return parts.join('\r\n')
}

/**
 * A calendar file of expiry dates, one all-day event per live card with a
 * reminder two days ahead. The code and PIN stay out of the file on purpose:
 * calendars sync to other machines and other people's phones.
 */
export function cardsToIcs(cards: GiftCard[], now: Date = new Date()): string {
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const stamp = `${now.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`
  const events = cards
    .filter((card) => card.status === 'active' && card.value > 0 && card.expiry >= today)
    .sort((a, b) => a.expiry.localeCompare(b.expiry))
    .map((card) => {
      const body = [
        `Balance ₹${card.value}.`,
        `Expires ${formatDate(card.expiry)}.`,
        'Open Card Crate for the code; codes never leave your device.',
      ].join(' ')
      return [
        'BEGIN:VEVENT',
        `UID:${card.id}@card-crate`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${dayStamp(card.expiry)}`,
        `DTEND;VALUE=DATE:${nextDayStamp(card.expiry)}`,
        `SUMMARY:${escapeIcsText(`${card.brand} gift card expires`)}`,
        `DESCRIPTION:${escapeIcsText(body)}`,
        'BEGIN:VALARM',
        'TRIGGER:-P2D',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeIcsText(`${card.brand} gift card expires in 2 days`)}`,
        'END:VALARM',
        'END:VEVENT',
      ]
        .map(foldIcsLine)
        .join('\r\n')
    })

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Card Crate//Expiry reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Card Crate expiries',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
