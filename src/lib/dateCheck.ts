/**
 * One expiry date, read more than once.
 *
 * A "13/10/27" printed in small type on a phone screenshot comes back as
 * "18/10/27" often enough that a single read cannot be trusted: at 360px the
 * 3 and the 8 differ by a couple of dark pixels. The reader is asked again on
 * a magnified crop of that one line, and when the readings disagree a third
 * read decides between them. The value shown is the one most readings agree on;
 * if nothing agrees, the first reading stays and the field is flagged, so the
 * date is never silently "corrected" to a guess.
 */
import { detectExpiry } from './extract.ts'

export type ExpiryReading = {
  /** The date the review card starts from. */
  value: string
  /** True when the readings did not all agree, so the field needs a person. */
  disagree: boolean
  /** The distinct dates the readings produced, in the order they arrived. */
  seen: string[]
}

/** Every distinct parse of the readings, most-agreed first. */
export function voteExpiry(reads: (string | null)[], fallback = ''): ExpiryReading {
  const seen: string[] = []
  const counts = new Map<string, number>()
  for (const read of reads) {
    const iso = read ?? ''
    if (!iso) continue
    if (!seen.includes(iso)) seen.push(iso)
    counts.set(iso, (counts.get(iso) ?? 0) + 1)
  }
  const total = reads.filter((read) => Boolean(read)).length
  if (seen.length === 0) return { value: fallback, disagree: false, seen }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1])
  const [best, bestCount] = ranked[0]
  // A tie keeps the first reading: neither reading earned the field.
  const winner =
    ranked.length > 1 && bestCount === ranked[1][1] ? fallback || seen[0] : best
  return { value: winner, disagree: seen.length > 1 || bestCount < total, seen }
}

/** The short forms a printed date may take, for finding its line on the page. */
export function dateTokens(iso: string): string[] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return []
  const [, year, month, day] = match
  const short = year.slice(2)
  const d = String(Number(day))
  const m = String(Number(month))
  const tokens: string[] = []
  for (const sep of ['/', '-', '.']) {
    tokens.push(`${day}${sep}${month}${sep}${year}`, `${d}${sep}${m}${sep}${short}`)
    tokens.push(`${day}${sep}${month}${sep}${short}`, `${d}${sep}${m}${sep}${year}`)
  }
  return tokens
}

/** A crop read as a date; parse failures come back as null, never as a guess. */
export function readExpiryFromText(text: string, now = Date.now()): string | null {
  return detectExpiry(text, now)?.value ?? null
}
