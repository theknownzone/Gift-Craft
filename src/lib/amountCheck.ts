/**
 * One amount, read twice.
 *
 * Tesseract glues the rupee sign onto the digits when the glyph is small — the
 * "₹750" in a phone screenshot comes back as "3750". A second read of just the
 * amount's line, with the currency sign kept and everything else whitelisted
 * away, tells the glue apart from a genuine ₹3,750. These helpers are pure so
 * both readings can be checked without a browser.
 */

/** Digits only, with the decimal part kept: "₹1,250.75" → "1250.75". */
export function digitsOf(read: string | null | undefined): string | null {
  if (!read) return null
  const match = read.replace(/[\u20b9]/g, '').match(/\d[\d,]*(?:\.\d{1,2})?/)
  if (!match) return null
  return match[0].replace(/,/g, '')
}

export type AmountReading = {
  /** The amount to put in the review field, in rupees as printed. */
  value: string | null
  /** True when the two reads disagree and a human should look at the crop. */
  uncertain: boolean
  reason: 'agree' | 'glued-glyph' | 'disagree' | 'single' | 'none'
}

/**
 * Reconcile the two reads of one amount region.
 *
 * - Both reads agree → that number, confident.
 * - The second read carries a currency sign and its digits are the first read
 *   minus one leading digit → the sign was read as that digit ("3" + "750").
 * - Anything else that differs is left as the first read and marked uncertain,
 *   because guessing here is how a ₹750 voucher becomes ₹75,000 later.
 */
export function reconcileAmount(first: string | null, second: string | null): AmountReading {
  const a = digitsOf(first)
  const b = digitsOf(second)
  if (!a && !b) return { value: null, uncertain: false, reason: 'none' }
  if (!a) return { value: b, uncertain: Boolean(b), reason: 'single' }
  if (!b) return { value: a, uncertain: false, reason: 'single' }
  if (a === b) return { value: a, uncertain: false, reason: 'agree' }

  const glued = a.length === b.length + 1 && a.endsWith(b)
  if (glued) return { value: b, uncertain: true, reason: 'glued-glyph' }

  return { value: a, uncertain: true, reason: 'disagree' }
}

/** A short plain-language note for the review card, or null when the reads agree. */
export function amountNote(reading: AmountReading): string | null {
  if (!reading.uncertain) return null
  if (reading.reason === 'glued-glyph') return 'The rupee sign was read as a digit — check the amount'
  return 'Two readings disagree — check the amount'
}
