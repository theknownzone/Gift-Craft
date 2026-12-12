/**
 * The last few searches, newest first, kept on this device so a repeat lookup
 * is a tap instead of typing on a phone keyboard.
 */
export const RECENT_SEARCHES_KEY = 'card-crate.searches.v1'

export const RECENT_LIMIT = 5

/** Adds a query to the top of the list, folding case and spacing duplicates. */
export function pushRecent(list: string[], query: string, limit: number = RECENT_LIMIT): string[] {
  const clean = query.trim().replace(/\s+/g, ' ')
  if (clean.length < 2) return list
  const key = clean.toLowerCase()
  const rest = list.filter((item) => item.trim().toLowerCase() !== key)
  return [clean, ...rest.map((item) => item.trim())].slice(0, Math.max(1, Math.floor(limit)))
}

/** Tolerant reader: anything that is not a list of strings becomes an empty list. */
export function readRecent(raw: string | null): string[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length >= 2)
      .map((item) => item.trim())
      .slice(0, RECENT_LIMIT)
  } catch {
    return []
  }
}

/** Drops one saved search. */
export function forgetRecent(list: string[], query: string): string[] {
  const key = query.trim().toLowerCase()
  return list.filter((item) => item.toLowerCase() !== key)
}
