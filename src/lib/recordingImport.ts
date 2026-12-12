import type { ScanResult } from './extract.ts'

/**
 * A screen recording is a scroll, not a gallery: the same voucher passes the
 * camera several times and most frames are either a repeat of the last one or
 * mid-scroll blur. So the reader plans a few sample points, drops repeats and
 * smears before any OCR runs, and only merges two frames when they carry the
 * same printed code. Anything read on a single frame is handed to review as
 * uncertain, and a field that no frame showed is left empty — never guessed.
 */

export type FrameSignature = {
  /** 256-bit average hash over a 16x16 grid. */
  hash: bigint
  /** Laplacian variance over the same grid: flat pages score near zero. */
  sharp: number
  /** Downsampled luminance, kept so two frames can be compared by difference. */
  grid: Uint8Array
  gw: number
  gh: number
}

export type FrameVerdict = 'keep' | 'repeat' | 'blurry'

export type RecordingProgress = {
  stage: 'loading' | 'reading' | 'merging'
  frame: number
  total: number
  time: number
  duration: number
  found: number
  skipped: number
}

export type Hit = {
  time: number
  confidence: number
  code: string
  brand?: string
  pin?: string
  balance?: string
  expiry?: string
  shot?: string
}

export type Candidate = {
  code: string
  brand?: string
  pin?: string
  balance?: string
  expiry?: string
  /** Seconds into the recording where this voucher was read. */
  frames: number[]
  /** Fields read on one frame only, or read two different ways. */
  uncertain: string[]
  conflicts: string[]
  bestTime: number
  shot?: string
}

export type RecordingOutcome = {
  candidates: Candidate[]
  frames: number
  repeats: number
  blurry: number
  noCode: number
  duration: number
}

export const FIELD_LABEL: Record<string, string> = {
  code: 'Code',
  brand: 'Merchant',
  pin: 'PIN',
  balance: 'Balance',
  expiry: 'Expiry',
}

const MAX_FRAMES = 40
const MIN_GAP = 0.34
const REPEAT_BITS = 3
/** Two frames this close in mean luminance are the same view, not a new one. */
const REPEAT_DIFF = 1
/** Below this Laplacian variance a frame is a smear, not a voucher. */
const BLUR_FLOOR = 30

/** Where to look: never denser than MIN_GAP, never more than MAX_FRAMES. */
export function planFrameTimes(
  durationSec: number,
  options: { max?: number; gap?: number; start?: number } = {},
): number[] {
  const max = Math.max(1, Math.floor(options.max ?? MAX_FRAMES))
  const gap = Math.max(0.1, options.gap ?? MIN_GAP)
  if (!Number.isFinite(durationSec) || durationSec <= 0) return [0]
  const start = Math.min(Math.max(0, options.start ?? 0.05), durationSec)
  const usable = Math.max(0.001, durationSec - start)
  const step = Math.max(gap, usable / max)
  const times: number[] = []
  for (let t = start; t < durationSec && times.length < max; t += step) {
    times.push(Math.round(t * 1000) / 1000)
  }
  return times
}

/**
 * One pass over the pixels: a fine grey grid feeds a 256-bit average hash (for
 * repeats), a Laplacian variance (for smears) and a mean absolute difference
 * (which catches a page that scrolled only a few pixels).
 */
export function frameSignature(
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): FrameSignature {
  const gw = Math.min(192, Math.max(8, width))
  const gh = Math.max(4, Math.round((gw * height) / Math.max(1, width)))
  const cells = new Float32Array(gw * gh)
  const counts = new Float32Array(gw * gh)
  for (let y = 0; y < height; y += 1) {
    const gy = Math.min(gh - 1, Math.floor((y * gh) / height))
    for (let x = 0; x < width; x += 1) {
      const gx = Math.min(gw - 1, Math.floor((x * gw) / width))
      const at = (y * width + x) * 4
      const luma = rgba[at] * 0.299 + rgba[at + 1] * 0.587 + rgba[at + 2] * 0.114
      const cell = gy * gw + gx
      cells[cell] += luma
      counts[cell] += 1
    }
  }
  for (let i = 0; i < cells.length; i += 1) {
    cells[i] = counts[i] > 0 ? cells[i] / counts[i] : 0
  }

  // Average hash over a 16x16 grid, compared with its own mean.
  const blocks = 16
  const hashCells = new Float32Array(blocks * blocks)
  for (let by = 0; by < blocks; by += 1) {
    for (let bx = 0; bx < blocks; bx += 1) {
      let sum = 0
      let n = 0
      for (let y = Math.floor((by * gh) / blocks); y < Math.floor(((by + 1) * gh) / blocks); y += 1) {
        for (let x = Math.floor((bx * gw) / blocks); x < Math.floor(((bx + 1) * gw) / blocks); x += 1) {
          sum += cells[y * gw + x]
          n += 1
        }
      }
      hashCells[by * blocks + bx] = n > 0 ? sum / n : 0
    }
  }
  const mean = hashCells.reduce((total, value) => total + value, 0) / hashCells.length
  let hash = BigInt(0)
  for (let i = 0; i < hashCells.length; i += 1) {
    if (hashCells[i] >= mean) hash |= BigInt(1) << BigInt(i)
  }

  // Laplacian variance: flat grey scores near zero, a mid-scroll smear low.
  let sum = 0
  let sumSq = 0
  let n = 0
  for (let y = 1; y < gh - 1; y += 1) {
    for (let x = 1; x < gw - 1; x += 1) {
      const i = y * gw + x
      const lap = 4 * cells[i] - cells[i - 1] - cells[i + 1] - cells[i - gw] - cells[i + gw]
      sum += lap
      sumSq += lap * lap
      n += 1
    }
  }
  const sharp = n > 0 ? sumSq / n - (sum / n) ** 2 : 0
  const grid = new Uint8Array(cells.length)
  for (let i = 0; i < cells.length; i += 1) {
    grid[i] = Math.max(0, Math.min(255, Math.round(cells[i])))
  }
  return { hash, sharp, grid, gw, gh }
}

/** Mean absolute luminance difference between two frames, 0–255. */
export function meanDiff(a: FrameSignature, b: FrameSignature): number {
  if (a.grid.length !== b.grid.length) return 255
  let total = 0
  for (let i = 0; i < a.grid.length; i += 1) total += Math.abs(a.grid[i] - b.grid[i])
  return total / a.grid.length
}

export function hamming(a: bigint, b: bigint): number {
  let diff = a ^ b
  let bits = 0
  while (diff > BigInt(0)) {
    bits += Number(diff & BigInt(1))
    diff >>= BigInt(1)
  }
  return bits
}

export function classifyFrame(
  signature: FrameSignature,
  previous: FrameSignature | null,
  options: { repeat?: number; blur?: number; diff?: number } = {},
): FrameVerdict {
  const repeat = options.repeat ?? REPEAT_BITS
  const blur = options.blur ?? BLUR_FLOOR
  const diff = options.diff ?? REPEAT_DIFF
  // A hash alone calls two different vouchers on the same pale page identical,
  // so a repeat also has to match on the pixels themselves.
  if (
    previous &&
    hamming(signature.hash, previous.hash) <= repeat &&
    meanDiff(signature, previous) <= diff
  ) {
    return 'repeat'
  }
  if (signature.sharp < blur) return 'blurry'
  return 'keep'
}

/** Codes keep their leading zeroes; only case and punctuation fold. */
export function codeKey(code: string): string {
  return code.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
}

/**
 * Glyphs a screen OCR pass routinely swaps on a voucher: O/0, I/1, S/5, B/8.
 * Folding them lets two reads of the same code meet, and nothing else.
 */
const AMBIGUOUS: Record<string, string> = {
  O: '0',
  Q: '0',
  D: '0',
  I: '1',
  L: '1',
  J: '1',
  S: '5',
  B: '8',
  Z: '2',
  G: '6',
  T: '7',
}

export function foldAmbiguous(code: string): string {
  return codeKey(code)
    .split('')
    .map((char) => AMBIGUOUS[char] ?? char)
    .join('')
}

/**
 * The same code as a phone OCR pass most often sees it: look-alike glyphs
 * folded and runs of one character collapsed, because "00O0" and "00" are one
 * print read with a doubling artefact at this resolution.
 */
export function canonicalCode(code: string): string {
  const folded = foldAmbiguous(code)
  let out = ''
  for (const char of folded) {
    if (out.endsWith(char)) continue
    out += char
  }
  return out
}

/** Same printed code, allowing for the characters OCR keeps confusing. */
export function sameCodeReading(a: string, b: string): boolean {
  const left = codeKey(a)
  const right = codeKey(b)
  if (left === right) return true
  if (left.length < 6 || right.length < 6) return false
  if (foldAmbiguous(left) === foldAmbiguous(right)) return true
  return canonicalCode(left) === canonicalCode(right) && Math.abs(left.length - right.length) <= 2
}

/**
 * Two reads are the same voucher when the code agrees (or agrees once the
 * confusable glyphs are folded) *and* at least one other printed field agrees.
 * A code on its own is never merged across readings.
 */
export function sameVoucher(a: Hit, b: Hit): boolean {
  if (!sameCodeReading(a.code, b.code)) return false
  if (a.balance && b.balance && a.balance !== b.balance) return false
  const brand = (value?: string) => (value ?? '').toLowerCase().replace(/[^a-z]/g, '')
  const pinMatches = !!a.pin && !!b.pin && a.pin === b.pin
  const brandMatches = !!a.brand && !!b.brand && brand(a.brand) === brand(b.brand)
  const balanceMatches = !!a.balance && !!b.balance && a.balance === b.balance
  if (codeKey(a.code) === codeKey(b.code)) return true
  return brandMatches || pinMatches || balanceMatches
}

/**
 * Frames that describe one voucher are clustered, then their fields combined
 * only where the frames agree. A field seen once is marked uncertain rather
 * than treated as confirmed, and a code read two ways is kept as the clearest
 * reading with the other named next to it.
 */
export function mergeHits(hits: Hit[]): Candidate[] {
  const usable = hits.filter((hit) => codeKey(hit.code).length > 0)
  const clusters: Hit[][] = []
  for (const hit of usable) {
    const match = clusters.find((cluster) => cluster.some((other) => sameVoucher(hit, other)))
    if (match) match.push(hit)
    else clusters.push([hit])
  }
  // A merge can make two clusters compatible (A~B, B~C); settle that once.
  let merged = true
  while (merged) {
    merged = false
    for (let i = 0; i < clusters.length && !merged; i += 1) {
      for (let j = i + 1; j < clusters.length && !merged; j += 1) {
        const linked = clusters[i].some((left) => clusters[j].some((right) => sameVoucher(left, right)))
        if (!linked) continue
        clusters[i] = [...clusters[i], ...clusters[j]]
        clusters.splice(j, 1)
        merged = true
      }
    }
  }

  const out: Candidate[] = []
  for (const group of clusters) {
    const ordered = [...group].sort((a, b) => b.confidence - a.confidence || a.time - b.time)
    const base = ordered[0]
    /**
     * Zero is the one glyph OCR usually turns into a letter (0 → O), never the
     * other way round, so on a tie the reading with more digits keeps the
     * printed zeroes; confidence decides after that.
     */
    const codePick = [...group].sort((a, b) => {
      const digits = (hit: Hit) => (codeKey(hit.code).match(/\d/g) ?? []).length
      return digits(b) - digits(a) || b.confidence - a.confidence || a.time - b.time
    })[0]
    const candidate: Candidate = {
      code: codePick.code,
      brand: base.brand,
      pin: base.pin,
      balance: base.balance,
      expiry: base.expiry,
      frames: [...new Set(group.map((hit) => hit.time))].sort((a, b) => a - b),
      uncertain: [],
      conflicts: [],
      bestTime: base.time,
      shot: base.shot ?? group.find((hit) => hit.shot)?.shot,
    }

    const codeReadings = [...new Set(group.map((hit) => codeKey(hit.code)))]
    if (codeReadings.length > 1) {
      candidate.uncertain.push('code')
      const shown = [...new Set(codeReadings.map((value) => canonicalCode(value)))]
        .slice(0, 3)
        .map((value) => `“${value}”`)
        .join(' and ')
      candidate.conflicts.push(`Code read ${shown} — keeping “${codeKey(codePick.code)}”`)
    }

    for (const field of ['brand', 'pin', 'balance', 'expiry'] as const) {
      const values = group.map((hit) => hit[field]).filter((value): value is string => !!value)
      if (values.length === 0) {
        candidate[field] = undefined
        continue
      }
      const distinct = [...new Set(values)]
      if (distinct.length === 1) {
        candidate[field] = distinct[0]
        if (values.length < 2) candidate.uncertain.push(field)
        continue
      }
      candidate[field] = base[field] ?? distinct[0]
      candidate.uncertain.push(field)
      candidate.conflicts.push(
        `${FIELD_LABEL[field]} read as ${distinct.map((value) => `“${value}”`).join(' and ')} — keeping “${candidate[field]}”`,
      )
    }
    if (!candidate.brand) candidate.uncertain.push('brand')
    if (!candidate.expiry) candidate.uncertain.push('expiry')
    out.push(candidate)
  }
  return out.sort((a, b) => a.bestTime - b.bestTime)
}

/**
 * The review screen already speaks the labelled-block format, so a recording
 * hands its candidates over as text and inherits the same parsing, duplicate
 * detection and review flags as a pasted list.
 */
export function candidatesToText(candidates: Candidate[]): string {
  return candidates
    .map((candidate) =>
      [
        candidate.brand && `Brand: ${candidate.brand}`,
        `Code: ${candidate.code}`,
        candidate.pin && `PIN: ${candidate.pin}`,
        candidate.balance && `Balance: ${candidate.balance}`,
        candidate.expiry && `Expiry: ${candidate.expiry}`,
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n\n')
}

/** One-line reason shown next to a doubtful field on the review row. */
export function uncertaintyNotes(candidate: Candidate): string[] {
  const notes: string[] = []
  for (const field of candidate.uncertain) {
    const label = FIELD_LABEL[field] ?? field
    if (candidate.conflicts.some((line) => line.startsWith(`${label} read`))) continue
    if (field === 'code') {
      notes.push('Code read two ways — check it')
      continue
    }
    if (field === 'brand') {
      if (!candidate.brand) notes.push('Merchant not read — check it')
      else notes.push('Merchant read on one frame — check it')
      continue
    }
    if (field === 'expiry' && !candidate.expiry) {
      notes.push('Expiry not read — add it if the voucher shows one')
      continue
    }
    notes.push(`${label} read on one frame — check it`)
  }
  for (const line of candidate.conflicts) notes.push(line)
  return notes
}

export type RecordingFailure = 'decode' | 'empty' | 'cancelled'

export class RecordingError extends Error {
  reason: RecordingFailure

  constructor(reason: RecordingFailure, message: string) {
    super(message)
    this.name = 'RecordingError'
    this.reason = reason
  }
}

function waitFor(target: EventTarget, event: string, timeout: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      target.removeEventListener(event, done)
      reject(new Error(`Timed out waiting for ${event}`))
    }, timeout)
    const done = () => {
      window.clearTimeout(timer)
      target.removeEventListener(event, done)
      resolve()
    }
    target.addEventListener(event, done, { once: true })
  })
}

/**
 * Reads a locally chosen video. Frames are decoded one at a time, so a phone
 * only ever holds one at full size, and everything — the object URL, the video
 * element, the canvas — is released on the way out, including on cancel.
 */
export async function readRecording(
  file: File,
  options: {
    onProgress?: (progress: RecordingProgress) => void
    signal?: AbortSignal
    /** Injected so the pipeline can be tested without the OCR engine. */
    read?: (blob: Blob) => Promise<ScanResult & { shot: string }>
  } = {},
): Promise<RecordingOutcome> {
  const { onProgress, signal } = options
  const read = options.read ?? (await import('./ocr.ts')).scanScreenshot
  const url = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.preload = 'auto'
  video.muted = true
  video.playsInline = true
  video.crossOrigin = 'anonymous'
  const canvas = document.createElement('canvas')
  let ctx: CanvasRenderingContext2D | null = null

  const check = () => {
    if (signal?.aborted) throw new RecordingError('cancelled', 'Recording import was cancelled')
  }

  try {
    onProgress?.({ stage: 'loading', frame: 0, total: 0, time: 0, duration: 0, found: 0, skipped: 0 })
    video.src = url
    video.load()
    try {
      await waitFor(video, 'loadedmetadata', 12000)
    } catch {
      throw new RecordingError('decode', 'This browser could not open that video')
    }
    const duration = video.duration
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new RecordingError('decode', 'This video has no readable length')
    }
    const times = planFrameTimes(duration)
    const scale = Math.min(1, 1200 / Math.max(1, video.videoWidth || 1200))
    canvas.width = Math.max(320, Math.round((video.videoWidth || 900) * scale))
    canvas.height = Math.max(240, Math.round((video.videoHeight || 1600) * scale))
    ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new RecordingError('decode', 'This browser cannot draw video frames')

    const hits: Hit[] = []
    let previous: FrameSignature | null = null
    let repeats = 0
    let blurry = 0
    let noCode = 0
    let readable = 0

    for (let index = 0; index < times.length; index += 1) {
      check()
      const time = times[index]
      try {
        video.currentTime = time
        await waitFor(video, 'seeked', 4000)
      } catch {
        continue
      }
      check()
      try {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      } catch {
        throw new RecordingError('decode', 'This browser could not draw that video')
      }
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const signature = frameSignature(image.data, canvas.width, canvas.height)
      image.data.fill(0)
      const verdict = classifyFrame(signature, previous)
      if (verdict === 'repeat') {
        repeats += 1
        onProgress?.({
          stage: 'reading',
          frame: index + 1,
          total: times.length,
          time,
          duration,
          found: hits.length,
          skipped: repeats + blurry,
        })
        continue
      }
      previous = signature
      if (verdict === 'blurry') {
        blurry += 1
        onProgress?.({
          stage: 'reading',
          frame: index + 1,
          total: times.length,
          time,
          duration,
          found: hits.length,
          skipped: repeats + blurry,
        })
        continue
      }
      readable += 1
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.88),
      )
      if (!blob) continue
      let result: ScanResult & { shot: string }
      try {
        result = await read(blob)
      } catch {
        // A single unreadable frame must not lose the ones already found.
        continue
      }
      check()
      const code = result.code?.value ?? ''
      if (!code) {
        noCode += 1
      } else {
        hits.push({
          time,
          confidence: result.ocrConfidence,
          code,
          brand: result.brand?.value,
          pin: result.pin?.value,
          balance: result.value?.value,
          expiry: result.expiry?.value,
          shot: result.shot,
        })
      }
      onProgress?.({
        stage: 'reading',
        frame: index + 1,
        total: times.length,
        time,
        duration,
        found: hits.length,
        skipped: repeats + blurry,
      })
    }

    onProgress?.({
      stage: 'merging',
      frame: times.length,
      total: times.length,
      time: duration,
      duration,
      found: hits.length,
      skipped: repeats + blurry,
    })
    const candidates = mergeHits(hits)
    if (candidates.length === 0) {
      throw new RecordingError('empty', readable === 0 ? 'No usable frames in that recording' : 'No voucher codes were readable')
    }
    return { candidates, frames: times.length, repeats, blurry, noCode, duration }
  } finally {
    try {
      video.pause()
    } catch {
      // Already stopped.
    }
    video.removeAttribute('src')
    try {
      video.load()
    } catch {
      // Detaching is best-effort.
    }
    canvas.width = 0
    canvas.height = 0
    URL.revokeObjectURL(url)
  }
}
