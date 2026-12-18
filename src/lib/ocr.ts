import type { ScanResult, TextLine } from './extract'
import { extractCards, columnSplit } from './extract'
import { positionedRows } from './ocrColumns'
import { reconcileAmount } from './amountCheck'
import { dateTokens, readExpiryFromText, voteExpiry } from './dateCheck'

/**
 * Screenshot → text, entirely inside the browser. The engine, its wasm core and
 * the English model are served from this app's own files (public/tesseract,
 * public/tessdata), so the image never leaves the device and there is no CDN
 * round trip.
 *
 * A batch of twenty screenshots reads faster with two engines in parallel where
 * the phone can spare the memory, and a screenshot that was read once is
 * remembered, so dropping the same files again is instant.
 */

export type ScanStage = 'preparing' | 'starting' | 'reading'

/** Where the seconds went, so a slow scan can name the slow step. */
export type ScanTimings = { decode: number; prepare: number; engine: number; read: number; total: number }

export type ScanOptions = {
  omitPreview?: boolean
  signal?: AbortSignal
  onTiming?: (timings: Partial<ScanTimings>) => void
}

export type ScanPage = ScanResult & {
  shot: string
  lines: TextLine[]
  timings: ScanTimings
  pages: ScanResult[]
  amountChecks?: AmountProbe[]
}

/** What the two reads of one amount region said, and the crop they came from. */
export type AmountProbe = {
  pageIndex?: number
  first: string
  second: string
  chosen: string
  uncertain: boolean
  crop: string
}

type TessWord = { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }
type TessLine = { text?: string; words?: TessWord[]; bbox?: { x0: number; y0: number; x1: number; y1: number } }
type TessPage = {
  text: string
  confidence: number
  blocks?: { paragraphs?: { lines?: TessLine[] }[] }[] | null
}

type TessWorker = {
  recognize: (
    image: HTMLCanvasElement | string,
    options?: { rotateAuto?: boolean },
    output?: { blocks?: boolean },
  ) => Promise<{ data: TessPage }>
  setParameters: (params: Record<string, string>) => Promise<unknown>
  terminate: () => Promise<unknown>
}


type Report = (stage: ScanStage, progress: number) => void

type Slot = { worker: Promise<TessWorker>; busy: boolean; report: Report | null; ready: boolean }

let slots: Slot[] = []
const waiting: ((slot: Slot) => void)[] = []
let cache = new WeakMap<Blob, ScanPage>()

/**
 * Probe with the same plain GET the worker makes: the service worker answers
 * engine files from its cache, and a ranged request trips it. The body is read
 * to the end rather than cancelled — a cancel logs ERR_ABORTED for the engine
 * file on every page load, and the full read is the download the worker needs
 * anyway, now already in the HTTP cache.
 */
let langPacked: Promise<boolean> | null = null
function langIsGzipped(): Promise<boolean> {
  if (!langPacked) {
    langPacked = (async () => {
      try {
        const probe = await fetch('/tessdata/eng.traineddata.gz')
        if (!probe.ok) return false
        const bytes = new Uint8Array(await probe.arrayBuffer())
        // gzip magic (0x1f 0x8b). A host that answers an unknown path with its
        // HTML shell returns 200, so the status alone would be a lie.
        return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b
      } catch {
        return false
      }
    })()
  }
  return langPacked
}

async function createWorker(report: (message: { status: string; progress: number }) => void): Promise<TessWorker> {
  // The Android bundle always includes the gzip language pack. Avoid a
  // second multi-megabyte read just to inspect the two magic bytes.
  const [{createWorker:make,PSM},gzip]=await Promise.all([
    import('tesseract.js'),
    location.hostname==='appassets.androidplatform.net' ? Promise.resolve(true) : langIsGzipped()
  ])
  const worker = await make('eng', 1, {
    workerPath: '/tesseract/worker.min.js',
    corePath: '/tesseract',
    langPath: '/tessdata',
    gzip,
    logger: report,
  })
  // A card screenshot is one block of text: single-block layout reads labels and
  // the numbers under them in line order, and skips the page-layout guesswork.
  await worker.setParameters({
    tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
    preserve_interword_spaces: '1',
    user_defined_dpi: '96',
  })
  return worker as unknown as TessWorker
}

/** Two engines only where the phone has the cores and the memory for it. */
export function scanParallelism(): number {
  if (typeof navigator === 'undefined') return 1
  const cores = navigator.hardwareConcurrency ?? 2
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 4
  return cores >= 6 && memory >= 4 ? 2 : 1
}

function connect(slot: Slot): Promise<TessWorker> {
  return createWorker((message) => {
    const handler = slot.report
    if (!handler) return
    if (message.status === 'recognizing text') handler('reading', message.progress)
    else handler('starting', Math.min(0.9, message.progress))
  })
}

function openSlot(report: Report | null): Slot {
  const slot: Slot = { worker: Promise.resolve(null as unknown as TessWorker), busy: true, report, ready: false }
  slot.worker = connect(slot).catch((error) => {
    slots = slots.filter((entry) => entry !== slot)
    throw error
  })
  void slot.worker.then(
    () => {
      slot.ready = true
    },
    () => undefined,
  )
  slots.push(slot)
  return slot
}

/** An engine that stopped answering is unusable: drop it and build a new one. */
function restartSlot(slot: Slot): void {
  void slot.worker.then(
    (worker) => void worker.terminate().catch(() => undefined),
    () => undefined,
  )
  slot.ready = false
  slot.worker = connect(slot).catch((error) => {
    slots = slots.filter((entry) => entry !== slot)
    throw error
  })
  void slot.worker.then(
    () => {
      slot.ready = true
    },
    () => undefined,
  )
}

async function acquire(report: Report | null): Promise<Slot> {
  const free = slots.find((slot) => !slot.busy)
  if (free) {
    free.busy = true
    free.report = report
    return free
  }
  if (slots.length < scanParallelism()) return openSlot(report)
  return new Promise<Slot>((resolve) => {
    waiting.push((slot) => {
      slot.busy = true
      slot.report = report
      resolve(slot)
    })
  })
}

function release(slot: Slot): void {
  slot.report = null
  slot.busy = false
  const next = waiting.shift()
  if (next) next(slot)
}

/** Warm one engine up in the background so the first scan feels instant. The
 *  second one waits for a scan to finish first: starting both at launch is what
 *  left a slow phone spinning before it had read a single line. */
export function prewarmOcr(): void {
  if (slots.length > 0) return
  const slot = openSlot(null)
  slot.busy = false
  void slot.worker.catch(() => undefined)
}

// Start the spare when the picker opens, only on capable devices. Never
// wait for it on the critical path and never reserve it from a queued batch.
export function prepareScanner(){
  prewarmOcr()
  const first=slots[0]
  if(scanParallelism()<2 || !first || slots.length>1)return
  void first.worker.then(()=>{
    if(slots.includes(first)&&!first.busy&&slots.length===1)warmSecondEngine()
  },()=>{})
}

/** A second warm engine is only worth its memory once the device has shown it
 *  can read a page; from then on one page is read as two bands at once. */
function warmSecondEngine(): void {
  if (scanParallelism() < 2 || slots.length >= 2) return
  const open = () => {
    if (!slots.length || slots.length >= scanParallelism()) return
    const slot = openSlot(null)
    slot.busy = false
    void slot.worker.catch(() => undefined)
  }
  if (typeof requestIdleCallback === 'function') requestIdleCallback(open, { timeout: 5000 })
  else setTimeout(open, 2500)
}

/* 1400, not 1600: four phone-shaped screenshots (Zomato, Nykaa, BookMyShow,
   Amazon, 1080×2160) read the same brand, amount, code, PIN and expiry at both
   sizes, and 1400 spent 1.9–2.2 s against 2.4–2.8 s. The small digits stay safe
   because the amount and date probes re-read their own crops at 3–7×. */
export const MAX_SIDE = 1400
export const SHOT_MAX_SIDE = 1200

function abortError(): Error {
  const error = new Error('Scan cancelled')
  error.name = 'AbortError'
  return error
}

function checkAbort(signal?: AbortSignal): void {
  if (signal?.aborted) throw abortError()
}

/**
 * A phone camera writes the picture sideways and records how to turn it back in
 * the JPEG's EXIF block. Reading it here is what stops a landscape photo from
 * being OCR'd on its side and coming back as "0 found" after a minute of work.
 */
export async function exifOrientation(file: Blob): Promise<number> {
  return (await exifInfo(file)).orientation
}

/** The turning instruction, and whether the file carried one at all: a picture
 *  whose pixels we already know are upright needs no orientation search. */
async function exifInfo(file: Blob): Promise<{ orientation: number; tagged: boolean }> {
  if (!file.type.includes('jpeg') && !file.type.includes('jpg')) return { orientation: 1, tagged: false }
  let head: Uint8Array
  try {
    head = new Uint8Array(await file.slice(0, 128 * 1024).arrayBuffer())
  } catch {
    return { orientation: 1, tagged: false }
  }
  if (head.length < 4 || head[0] !== 0xff || head[1] !== 0xd8) return { orientation: 1, tagged: false }
  let offset = 2
  while (offset + 4 <= head.length) {
    if (head[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = head[offset + 1]
    if (marker === 0xd8 || marker === 0x01 || marker === 0xff) {
      offset += marker === 0xff ? 1 : 2
      continue
    }
    const size = (head[offset + 2] << 8) | head[offset + 3]
    if (marker === 0xe1 && size > 8) {
      const exif = offset + 4
      const isExif =
        head[exif] === 0x45 && head[exif + 1] === 0x78 && head[exif + 2] === 0x69 && head[exif + 3] === 0x66
      if (isExif) {
        const tiff = exif + 6
        const little = head[tiff] === 0x49
        const read16 = (at: number) =>
          little ? head[at] | (head[at + 1] << 8) : (head[at] << 8) | head[at + 1]
        const read32 = (at: number) =>
          little
            ? head[at] | (head[at + 1] << 8) | (head[at + 2] << 16) | (head[at + 3] << 24)
            : (head[at] << 24) | (head[at + 1] << 16) | (head[at + 2] << 8) | head[at + 3]
        const ifd = tiff + read32(tiff + 4)
        if (ifd > 0 && ifd + 2 < head.length) {
          const count = read16(ifd)
          for (let index = 0; index < count; index += 1) {
            const entry = ifd + 2 + index * 12
            if (entry + 12 > head.length) break
            if (read16(entry) === 0x0112) {
              const value = read16(entry + 8)
              return { orientation: value >= 1 && value <= 8 ? value : 1, tagged: true }
            }
          }
        }
      }
    }
    if (size <= 0) break
    offset += 2 + size
  }
  return { orientation: 1, tagged: false }
}

/**
 * Source→canvas matrix so the picture lands upright. Every EXIF orientation is
 * a mirror across the source x axis and/or a clockwise quarter turn, so both
 * are read off the tag as flags and the matrix is built from them — no per-value
 * table, and a tag we have never seen falls through to a plain copy.
 */
function orientationMatrix(
  orientation: number,
  width: number,
  height: number,
): [number, number, number, number, number, number] {
  const mirrored = orientation === 2 || orientation === 4 || orientation === 5 || orientation === 7
  const quarters =
    orientation === 6 || orientation === 7 ? 1
    : orientation === 3 || orientation === 4 ? 2
    : orientation === 5 || orientation === 8 ? 3
    : 0
  const angle = (quarters * Math.PI) / 2
  const cos = Math.round(Math.cos(angle))
  const sin = Math.round(Math.sin(angle))
  const a = mirrored ? -cos : cos
  const b = mirrored ? -sin : sin
  const c = -sin
  const d = cos
  // Slide the turned rectangle back onto the canvas: no corner may land at a
  // negative coordinate, whatever the turn did to the width and height.
  let minX = 0
  let minY = 0
  for (const [x, y] of [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ]) {
    minX = Math.min(minX, a * x + c * y)
    minY = Math.min(minY, b * x + d * y)
  }
  return [a, b, c, d, -minX, -minY]
}

export function swapped(orientation: number): boolean {
  return orientation >= 5 && orientation <= 8
}

/**
 * Downscales, greys and stretches contrast — tesseract reads that far better
 * than a dark-mode phone screenshot at 3000px.
 */
export async function prepareImage(
  file: Blob,
  signal?: AbortSignal,
  omitPreview=false,
): Promise<{ canvas: HTMLCanvasElement; shot: string; orientation: number; upright: boolean; decodedAt: number }> {
  const { orientation, tagged } = await exifInfo(file)
  // A screenshot is never stored sideways, and a photo that recorded its turn
  // is already drawn upright below, so only an untagged JPEG is a maybe.
  const upright = tagged || !/jpe?g/i.test(file.type)
  checkAbort(signal)
  // Ask the browser for the raw pixels and rotate them ourselves: "from-image"
  // is not honoured everywhere, and a double rotation reads worse than none.
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'none' })
  } catch {
    bitmap = await createImageBitmap(file)
  }
  const decodedAt = performance.now()
  if (signal?.aborted) { bitmap.close(); throw abortError() }
  const turned = swapped(orientation)
  const sourceW = bitmap.width
  const sourceH = bitmap.height
  const uprightW = turned ? sourceH : sourceW
  const uprightH = turned ? sourceW : sourceH
  const scale = Math.min(1, MAX_SIDE / Math.max(uprightW, uprightH))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(uprightW * scale))
  canvas.height = Math.max(1, Math.round(uprightH * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is unavailable in this browser')
  const [a, b, c, d, e, f] = orientationMatrix(orientation, sourceW, sourceH)
  ctx.setTransform(
    a * scale,
    b * scale,
    c * scale,
    d * scale,
    e * scale,
    f * scale,
  )
  ctx.drawImage(bitmap, 0, 0)

  // ScanDialog already owns an object URL. Only build a JPEG when the
  // caller needs a durable attachment, e.g. the manual add form.
  let preview=''
  if(!omitPreview){
    const shotScale = Math.min(1, SHOT_MAX_SIDE / Math.max(canvas.width, canvas.height))
    const shot = document.createElement('canvas')
    shot.width = Math.max(1, Math.round(canvas.width * shotScale))
    shot.height = Math.max(1, Math.round(canvas.height * shotScale))
    const shotCtx = shot.getContext('2d')
    if (shotCtx) shotCtx.drawImage(canvas, 0, 0, shot.width, shot.height)
    preview=shot.toDataURL('image/jpeg',0.82)
  }
  bitmap.close()

  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const data = pixels.data
  let min = 255
  let max = 0
  const grey = new Uint8ClampedArray(data.length / 4)
  for (let i = 0, g = 0; i < data.length; i += 4, g++) {
    const value = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0
    grey[g] = value
    if (value < min) min = value
    if (value > max) max = value
  }
  // One lookup table instead of a divide per pixel on the way back: on a phone
  // this is the difference between a stopwatch tick and a visible pause.
  const span = Math.max(1, max - min)
  const lut = new Uint8ClampedArray(256)
  for (let value = 0; value < 256; value += 1) {
    lut[value] = ((value - min) / span) * 255
  }
  for (let i = 0, g = 0; i < data.length; i += 4, g++) {
    const value = lut[grey[g]]
    data[i] = value
    data[i + 1] = value
    data[i + 2] = value
  }
  ctx.putImageData(pixels, 0, 0)

  return { canvas, shot: preview, orientation, upright, decodedAt }
}

// Two screenshots can have the same name and size but different codes.
export function forgetScanCache(): void {
  cache = new WeakMap()
}

/** Flatten tesseract's block→paragraph→line tree into positioned lines. */
export function lineBoxes(page: TessPage): TextLine[] {
  const rows: TessWord[][] = []
  for (const block of page.blocks ?? []) {
    for (const paragraph of block.paragraphs ?? []) {
      for (const line of paragraph.lines ?? []) {
        const words = (line.words ?? []).filter(word => word.text.trim())
        if (words.length) rows.push(words)
        else if (line.text?.trim() && line.bbox) rows.push([{text: line.text.trim(), bbox: line.bbox}])
      }
    }
  }
  return positionedRows(rows)
}

/**
 * Read one amount line a second time, with only digits, separators and the
 * rupee sign allowed through. The crop that was read is returned too, so the
 * review card can show what the second reading actually saw.
 */
async function rereadAmount(
  worker: TessWorker,
  canvas: HTMLCanvasElement,
  line: TextLine,
): Promise<{ text: string; crop: string } | null> {
  const pad = 6
  const x0 = Math.max(0, Math.floor(line.x0 - pad))
  const y0 = Math.max(0, Math.floor((line.y0 ?? 0) - pad))
  const x1 = Math.min(canvas.width, Math.ceil(line.x1 + pad))
  const y1 = Math.min(canvas.height, Math.ceil((line.y1 ?? (line.y0 ?? 0) + 26) + pad))
  const w = x1 - x0
  const h = y1 - y0
  if (w < 8 || h < 8) return null
  const crop = document.createElement('canvas')
  crop.width = w
  crop.height = h
  const ctx = crop.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(canvas, x0, y0, w, h, 0, 0, w, h)
  const big = document.createElement('canvas')
  big.width = w * 3
  big.height = h * 3
  const bctx = big.getContext('2d')
  if (!bctx) return null
  bctx.imageSmoothingEnabled = true
  bctx.drawImage(crop, 0, 0, big.width, big.height)
  await worker.setParameters({
    tessedit_pageseg_mode: '7',
    tessedit_char_whitelist: '₹0123456789.,',
  })
  try {
    const { data } = await worker.recognize(big)
    return { text: data.text.trim(), crop: crop.toDataURL('image/png') }
  } finally {
    await worker.setParameters({
      tessedit_pageseg_mode: '6',
      tessedit_char_whitelist: '',
    }).catch(() => undefined)
  }
}

/** The pixels behind one line of text, for the review card to show. */
function cropRegion(canvas: HTMLCanvasElement, line: TextLine): string | null {  const pad = 6
  const x0 = Math.max(0, Math.floor(line.x0 - pad))
  const y0 = Math.max(0, Math.floor((line.y0 ?? 0) - pad))
  const x1 = Math.min(canvas.width, Math.ceil(line.x1 + pad))
  const y1 = Math.min(canvas.height, Math.ceil((line.y1 ?? (line.y0 ?? 0) + 26) + pad))
  const w = x1 - x0
  const h = y1 - y0
  if (w < 8 || h < 8) return null
  const crop = document.createElement('canvas')
  crop.width = w
  crop.height = h
  const ctx = crop.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(canvas, x0, y0, w, h, 0, 0, w, h)
  return crop.toDataURL('image/png')
}

/**
 * Attaches the source crop to every labelled field the parser flagged, so the
 * review card shows the line the reader actually saw beside the flag.
 */
function probeConflicts(canvas: HTMLCanvasElement, lines: TextLine[], pages: ScanResult[]): void {
  for (const page of pages) {
    if (!page.conflicts?.length) continue
    page.conflicts = page.conflicts.map((conflict) => {
      const label = conflict.field === 'pin' ? /\b(?:pi?n|pincode)\b/i : /\bcode\b/i
      const line = lines.find((entry) => label.test(entry.text))
      const crop = line ? cropRegion(canvas, line) : null
      return crop ? { ...conflict, crop } : conflict
    })
  }
}

/** For each voucher whose amount came back without a readable rupee sign, read
 *  that one line again and reconcile the two readings. This is the step that
 *  separates a glued "₹750 → 3750" from a genuine ₹3,750. */
async function probeAmounts(
  worker: TessWorker,
  canvas: HTMLCanvasElement,
  lines: TextLine[],
  pages: ScanResult[],
): Promise<AmountProbe[]> {
  const checks: AmountProbe[] = []
  for (const page of pages) {
    if (!page.value) continue
    const first = page.value.value
    const digits = first.replace(/[^\d.]/g, '')
    if (digits.length < 2) continue
    const glyphInText = /₹|rs\.?|inr/i.test(page.text)
    if (glyphInText && page.value.confidence >= 0.5) continue
    const plain = (text: string) => text.replace(/[\s,]/g, '')
    const line =
      lines.find((entry) => plain(entry.text).includes(digits) && !/₹|rs\.?|inr/i.test(entry.text)) ??
      lines.find((entry) => plain(entry.text).includes(digits))
    if (!line) continue
    const second = await rereadAmount(worker, canvas, line)
    if (!second) continue
    const reading = reconcileAmount(first, second.text)
    if (!reading.value) continue
    if (reading.value !== first) {
      page.value = {
        ...page.value,
        value: reading.value,
        confidence: Math.min(page.value.confidence, 0.6),
        suspect: true,
      }
    } else if (reading.uncertain) {
      page.value = { ...page.value, suspect: true }
    }
    checks.push({
      first,
      second: second.text,
      chosen: reading.value,
      uncertain: reading.uncertain,
      crop: second.crop,
    })
  }
  return checks
}

/** One more read of a single line at `scale`, with no whitelist so a month
 *  name survives; the crop comes back too, for the review card. */
async function rereadLine(
  worker: TessWorker,
  canvas: HTMLCanvasElement,
  line: TextLine,
  scale: number,
): Promise<{ text: string; crop: string } | null> {
  const pad = 8
  const x0 = Math.max(0, Math.floor(line.x0 - pad))
  const y0 = Math.max(0, Math.floor((line.y0 ?? 0) - pad))
  const x1 = Math.min(canvas.width, Math.ceil(line.x1 + pad))
  const y1 = Math.min(canvas.height, Math.ceil((line.y1 ?? (line.y0 ?? 0) + 26) + pad))
  const w = x1 - x0
  const h = y1 - y0
  if (w < 8 || h < 8) return null
  const crop = document.createElement('canvas')
  crop.width = w
  crop.height = h
  const ctx = crop.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(canvas, x0, y0, w, h, 0, 0, w, h)
  const big = document.createElement('canvas')
  big.width = w * scale
  big.height = h * scale
  const bctx = big.getContext('2d')
  if (!bctx) return null
  bctx.imageSmoothingEnabled = true
  bctx.imageSmoothingQuality = 'high'
  bctx.drawImage(crop, 0, 0, big.width, big.height)
  await worker.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '' })
  try {
    const { data } = await worker.recognize(big)
    return { text: data.text.trim(), crop: crop.toDataURL('image/png') }
  } finally {
    await worker.setParameters({ tessedit_pageseg_mode: '6' }).catch(() => undefined)
  }
}

/**
 * The date line, read again on a magnified crop. Small digits are where a phone
 * screenshot lies: "13/10/27" came back as "18/10/27" and was saved as clean.
 * Every reading votes; the majority is the value and any disagreement flags the
 * field, so a genuine 18/10/27 survives untouched and a wrong 18 is corrected
 * to the 13 the crop clearly shows.
 */
async function probeExpiries(
  worker: TessWorker,
  canvas: HTMLCanvasElement,
  lines: TextLine[],
  pages: ScanResult[],
): Promise<void> {
  for (const page of pages) {
    const iso = page.expiry?.value
    if (!iso) continue
    const tokens = dateTokens(iso)
    const carries = (text: string) => {
      const flat = text.replace(/\s+/g, '')
      return tokens.some((token) => flat.includes(token))
    }
    const line =
      lines.find((entry) => carries(entry.text) && /(expir|valid|till|upto|use by|through)/i.test(entry.text)) ??
      lines.find((entry) => carries(entry.text)) ??
      lines.find((entry) => /\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}/.test(entry.text))
    if (!line) continue

    const votes: string[] = [iso]
    const reads: string[] = []
    let crop: string | null = null
    const again = async (scale: number) => {
      const read = await rereadLine(worker, canvas, line, scale)
      if (!read) return null
      crop ??= read.crop
      reads.push(read.text)
      return readExpiryFromText(read.text)
    }

    const second = await again(3)
    if (second) votes.push(second)
    if (second !== iso) {
      const third = await again(5)
      if (third) votes.push(third)
      // Two magnified reads that still disagree earn one last look.
      if (second && third && second !== third) {
        const fourth = await again(7)
        if (fourth) votes.push(fourth)
      }
    }

    const vote = voteExpiry(votes, iso)
    page.expiryCrop = crop ?? undefined
    page.expiryReads = reads
    page.expiryDisagrees = vote.disagree
    if (vote.disagree) {
      page.expiry = {
        ...(page.expiry as NonNullable<ScanResult['expiry']>),
        value: vote.value,
        suspect: true,
        confidence: Math.min(page.expiry?.confidence ?? 0, 0.5),
      }
    }
  }
}

/** A free engine that has already finished starting, or null. Never opens or
 *  waits for one: a cold worker costs more to start than the band it would read. */
function takeIdleSlot(): Slot | null {
  const idle = slots.find((entry) => !entry.busy && entry.ready)
  if (!idle) return null
  idle.busy = true
  return idle
}

/** An engine that stopped answering must not leave the sheet spinning for ever. */
const READ_DEADLINE = 40000

async function withinDeadline<T>(run: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      run,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('The reader stopped answering')), ms)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/** Await a promise, but let Cancel end the wait: a cold engine download can be slow. */
function orAbort<T>(run: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return run
  if (signal.aborted) return Promise.reject(abortError())
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError())
    signal.addEventListener('abort', onAbort, { once: true })
    run.then(
      (value) => {
        signal.removeEventListener('abort', onAbort)
        resolve(value)
      },
      (error) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      },
    )
  })
}

/**
 * The quietest horizontal band in the middle of the page, in canvas pixels.
 * Cutting a page there lets two engines read it at the same time without ever
 * splitting a line of text.
 */
function cutRow(canvas: HTMLCanvasElement): number | null {
  if (canvas.height < 480 || canvas.width < 120) return null
  const width = 120
  const height = Math.max(4, Math.round((canvas.height / canvas.width) * width))
  const thumb = document.createElement('canvas')
  thumb.width = width
  thumb.height = height
  const ctx = thumb.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(canvas, 0, 0, width, height)
  const { data } = ctx.getImageData(0, 0, width, height)
  const ink = (row: number) => {
    let count = 0
    for (let x = 0; x < width; x += 1) if (data[(row * width + x) * 4] < 200) count += 1
    return count
  }
  const lo = Math.round(height * 0.3)
  const hi = Math.round(height * 0.7)
  let bestRow = -1
  let bestInk = Number.POSITIVE_INFINITY
  for (let row = lo; row < hi; row += 1) {
    let count = 0
    for (let y = Math.max(0, row - 1); y <= Math.min(height - 1, row + 1); y += 1) count += ink(y)
    if (count < bestInk) {
      bestInk = count
      bestRow = row
    }
  }
  if (bestRow < 0) return null
  return Math.round((bestRow / height) * canvas.height)
}

/** One band of a page, read on its own engine, with its lines moved back into
 *  whole-page coordinates so a code still pairs with its own column. */
async function readBand(
  worker: TessWorker,
  canvas: HTMLCanvasElement,
  y0: number,
  y1: number,
): Promise<{ text: string; confidence: number; height: number; lines: TextLine[] }> {
  const height = y1 - y0
  const band = document.createElement('canvas')
  band.width = canvas.width
  band.height = height
  const ctx = band.getContext('2d')
  if (!ctx) return { text: '', confidence: 0, height, lines: [] }
  ctx.drawImage(canvas, 0, -y0)
  const { data } = await worker.recognize(band, { rotateAuto: false }, { blocks: true })
  const lines = lineBoxes(data).map((line) => ({
    ...line,
    y0: (line.y0 ?? 0) + y0,
    y1: (line.y1 ?? 0) + y0,
  }))
  return { text: data.text, confidence: data.confidence, height, lines }
}

export async function scanScreenshot(
  file: Blob,
  onProgress?: Report,
  options: ScanOptions = {},
): Promise<ScanPage> {
  const { signal, onTiming } = options
  const startedAt = performance.now()
  checkAbort(signal)
  const remembered = cache.get(file)
  if (remembered && (remembered.shot || options.omitPreview)) {
    onProgress?.('reading', 1)
    return remembered
  }
  onProgress?.('preparing', 0)
  // Reserve the engine while the image is being shrunk: the two waits overlap
  // instead of adding up, which is most of the first-scan delay on a phone.
  const reserved = acquire(onProgress ?? null)
  let shot: Awaited<ReturnType<typeof prepareImage>>
  let prepared = performance.now()
  try {
    shot = await prepareImage(file, signal,options.omitPreview)
  } catch (error) {
    const spare = await reserved.catch(() => null)
    if (spare) release(spare)
    throw error
  }
  const afterPrepare = performance.now()
  onTiming?.({ decode: shot.decodedAt - startedAt, prepare: afterPrepare - shot.decodedAt })
  const slot = await reserved
  if (signal?.aborted) { release(slot); throw abortError() }
  const spare = shot.upright ? takeIdleSlot() : null
  let engineReady = afterPrepare
  let released = false
  let extra: Slot | null = null
  try {
    onProgress?.('starting', 0.05)
    const spareWorker = spare ? await spare.worker.catch(() => null) : null
    const cut = spareWorker ? cutRow(shot.canvas) : null
    let useTiles = Boolean(spareWorker && cut)
    const attempt = async (worker: TessWorker) => {
      checkAbort(signal)
      // Say what is really happening: a warm engine sends no messages of its
      // own, and "shrinking the picture" for half a minute reads as a freeze.
      onProgress?.('reading', 0.02)
      if (useTiles && spareWorker && cut) {
        // Two engines, one page: cut it on its quietest band and read both
        // halves at once. Same pixels, same size, roughly half the wait.
        const overlap = 16
        const height = shot.canvas.height
        const [top, bottom] = await Promise.all([
          readBand(worker, shot.canvas, 0, Math.min(height, cut + overlap)),
          readBand(spareWorker, shot.canvas, Math.max(0, cut - overlap), height),
        ])
        const weighed = top.height + bottom.height
        return {
          text: `${top.text}\n${bottom.text}`,
          confidence: weighed > 0 ? (top.confidence * top.height + bottom.confidence * bottom.height) / weighed : 0,
          lines: [...top.lines, ...bottom.lines],
        }
      }
      const { data } = await worker.recognize(
        shot.canvas,
        {
          // Only a JPEG with no EXIF can be any way up; everything else is
          // already the right way round and an orientation search just costs time.
          rotateAuto: !shot.upright,
        },
        // Line boxes are what pairs a code with its own column: without them
        // every side-by-side screenshot parses as one flat page of text.
        { blocks: true },
      )
      return { text: data.text, confidence: data.confidence, lines: lineBoxes(data) }
    }
    // A cold engine downloads megabytes over a phone link: that wait is progress,
    // not a stuck reader, so the read deadline starts only once the engine is up.
    const startEngine = async () => {
      const worker = await orAbort(slot.worker, signal)
      checkAbort(signal)
      return worker
    }
    let read: { text: string; confidence: number; lines: TextLine[] }
    try {
      const engine = await startEngine()
      engineReady = performance.now()
      onTiming?.({ engine: engineReady - afterPrepare })
      read = await orAbort(withinDeadline(attempt(engine), READ_DEADLINE), signal)
    } catch (error) {
      if (signal?.aborted) throw error
      // One stuck engine must not cost the file: drop it, and read the page on
      // a single engine the second time so a tired phone still gets its card.
      restartSlot(slot)
      useTiles = false
      onProgress?.('starting', 0.1)
      const engine = await startEngine()
      engineReady = performance.now()
      onTiming?.({ engine: engineReady - afterPrepare })
      read = await orAbort(withinDeadline(attempt(engine), READ_DEADLINE), signal)
    }
    const { text, confidence, lines } = read
    checkAbort(signal)
    prepared = performance.now()
    warmSecondEngine()
    const pages = extractCards(text, confidence / 100, lines)
    const columns = pages.length === 2 ? columnSplit(lines) : null
    const regions = columns ? [columns.left, columns.right] : pages.map(() => lines)
    pages.forEach((page,i) => probeConflicts(shot.canvas, regions[i], [page]))
    // The two re-reads need nothing from each other, so wherever a second engine
    // is warm they take one each instead of queueing behind the same worker.
    // A page too short to cut leaves its spare idle, so look for one of those.
    let probePartner = spareWorker
    if (!probePartner) {
      extra = takeIdleSlot()
      if (extra) probePartner = await extra.worker.catch(() => null)
    }
    const primary = await slot.worker
    const amountChecks: AmountProbe[] = []
    const verify = async (page: ScanResult, index: number, worker: TessWorker) => {
      checkAbort(signal)
      const checks = await probeAmounts(worker, shot.canvas, regions[index], [page])
      amountChecks.push(...checks.map(check => ({ ...check, pageIndex: index })))
      checkAbort(signal)
      await probeExpiries(worker, shot.canvas, regions[index], [page])
    }
    const verifyAll = async () => {
      if (pages.length === 2 && probePartner) {
        await Promise.all([verify(pages[0],0,primary), verify(pages[1],1,probePartner)])
      } else if (pages.length === 1 && probePartner) {
        const [checks] = await Promise.all([probeAmounts(primary,shot.canvas,lines,pages),probeExpiries(probePartner,shot.canvas,lines,pages)])
        amountChecks.push(...checks)
      } else {
        for (const [i,page] of pages.entries()) await verify(page,i,primary)
      }
    }
    await orAbort(verifyAll(), signal)
    checkAbort(signal)
    const timings: ScanTimings = {
      decode: shot.decodedAt - startedAt,
      prepare: afterPrepare - shot.decodedAt,
      engine: engineReady - afterPrepare,
      read: prepared - engineReady,
      total: performance.now() - startedAt,
    }
    onTiming?.(timings)
    const first = pages[0] ?? extractCards('')[0]
    const result: ScanPage = { ...first, shot: shot.shot, lines, timings, pages, amountChecks }
    cache.set(file, result)
    return result
  } finally {
    if (signal?.aborted) {
      for (const held of [slot, spare, extra]) if (held?.ready) restartSlot(held)
    }
    if (!released) {
      released = true
      release(slot)
      if (spare) release(spare)
      if (extra && extra !== spare) release(extra)
    }
  }
}

export async function shutdownOcr(): Promise<void> {
  const open = slots
  slots = []
  waiting.length = 0
  await Promise.all(
    open.map(async (slot) => {
      const worker = await slot.worker.catch(() => null)
      await worker?.terminate().catch(() => undefined)
    }),
  )
}
