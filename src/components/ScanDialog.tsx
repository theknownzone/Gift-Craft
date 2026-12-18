import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Category, GiftCard } from '../types'
import { CATEGORIES } from '../types'

import { newCard, normalizeCode } from '../lib/cards'
import { parseAmount } from '../lib/money'
import { prepareScanner, scanParallelism, scanScreenshot, type ScanStage } from '../lib/ocr'
import { checkScanFields, pinLength, scanNote, scanVerdict, stateMark } from '../lib/scanCheck'
import type { FieldKey } from '../lib/scanCheck'
import { extractCards, type FieldConflict, type OffscreenHint, type ScanResult } from '../lib/extract'
import { feedback } from '../lib/feedback.ts'
import { FlipDotDisplay } from './FlipDotDisplay'
import { Crato } from './Crato'
import { mascotEvent } from '../lib/mascotState'
import { useFocusTrap } from '../lib/useFocusTrap'
import { BrandLogo } from './BrandLogo'
import { CloseIcon, ImageIcon, PlusIcon, ScanIcon } from './Icons'

const IMAGE_NAME = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i

type Draft = {
  key: string
  fileName: string
  status: 'waiting' | 'scanning' | 'ready' | 'error'
  stage: ScanStage | null
  progress: number
  brand: string
  code: string
  pin: string
  txn: string
  value: string
  expiry: string
  category: Category
  shot: string | null
  /** The amount line as the reader saw it, when it had to be read twice. */
  amountCrop?: string
  /** The expiry line as the reader saw it, with what the re-reads said. */
  expiryCrop?: string
  expiryReads?: string[]
  expiryDisagrees?: boolean
  /** Labelled fields the reader flagged, with the crop each was read from. */
  conflicts?: FieldConflict[]
  /** The page said "Voucher 1/2" but only one panel was visible. */
  offscreen?: OffscreenHint
  /** Why the balance needs a look before this row can be saved. */
  amountNote?: string
  text: string
  confidence: number
  include: boolean
  duplicate: boolean
  /** Same code as an earlier draft in this import (not an existing voucher). */
  repeat?: boolean
  /** Where the milliseconds went, shown in the row's detail line. */
  timings?: { prepare: number; engine: number; read: number }
  /** When the picker handed the file over; every stage clock runs from here. */
  pickedAt?: number
  ms: number
  /** How sure the reader was per field; 1 means a person typed it. */
  fieldConf: Partial<Record<FieldKey, number>>
  error?: string
}

type Props = {
  paste:()=>void
  manual:()=>void
  bulk:()=>void
  initialSource?: File | string
  existingCodes: Set<string>
  onClose: () => void
  onAdd: (cards: GiftCard[]) => void
}

let counter = 0

function draftFromFile(file: File): Draft {
  counter += 1
  return {
    key: `scan-${Date.now()}-${counter}`,
    fileName: file.name || 'screenshot',
    status: 'waiting',
    stage: null,
    progress: 0,
    brand: '',
    code: '',
    pin: '',
    txn: '',
    value: '',
    expiry: '',
    category: 'Other',
    shot: null,
    text: '',
    confidence: 0,
    include: true,
    duplicate: false,
    ms: 0,
    fieldConf: {},
  }
}

/** A card is worth saving once we know what it is; a balance or date can follow later. */
function isComplete(draft: Draft): boolean {
  const amount = Number(draft.value)
  return (
    draft.brand.trim().length >= 2 &&
    normalizeCode(draft.code).length >= 8 &&
    Number.isFinite(amount) &&
    amount > 0
  )
}

/** Mark the second sighting of one code inside a single import. */
function withRepeats(drafts: Draft[]): Draft[] {
  const seen = new Set<string>()
  return drafts.map((draft) => {
    const code = normalizeCode(draft.code)
    if (!code || draft.duplicate) return { ...draft, repeat: false }
    if (seen.has(code)) return { ...draft, repeat: true, include: false }
    seen.add(code)
    return { ...draft, repeat: false }
  })
}

/**
 * One page's read text turned into a draft. A page can hold two vouchers side
 * by side, so callers ask for every card on it, not just the first.
 */
function fillDraft(
  draft: Draft,
  result: ScanResult,
  startedAt: number,
  existingCodes: Set<string>,
): Draft {
  const code = result.code?.value ?? ''
  const next: Draft = {
    ...draft,
    status: 'ready',
    progress: 1,
    brand: result.brand?.value ?? '',
    code,
    pin: result.pin?.value ?? '',
    txn: result.txn?.value ?? '',
    value: result.value?.value ?? '',
    expiry: result.expiry?.value ?? '',
    category: result.category,
    shot: (result as ScanResult & { shot?: string }).shot ?? draft.shot,
    text: result.text,
    duplicate: Boolean(code) && existingCodes.has(normalizeCode(code)),
    confidence: Math.round(
      ((result.brand?.confidence ?? 0) +
        (result.code?.confidence ?? 0) +
        (result.value?.confidence ?? 0) +
        (result.expiry?.confidence ?? 0)) /
        4 *
        100,
    ),
    ms: Math.round(performance.now() - startedAt),
    fieldConf: {
      brand: result.brand?.confidence ?? 0,
      code: result.code?.confidence ?? 0,
      pin: result.pin?.confidence ?? 0,
      txn: result.txn?.confidence ?? 0,
      value: result.value?.confidence ?? 0,
      expiry: result.expiry?.confidence ?? 0,
    },
    expiryCrop: result.expiryCrop,
    expiryReads: result.expiryReads,
    expiryDisagrees: result.expiryDisagrees,
    conflicts: result.conflicts,
    offscreen: result.offscreen,
  }
  // A labelled value that is missing or disagrees with the saved one goes to
  // review, whatever confidence the rest of the row collected.
  for (const conflict of next.conflicts ?? []) {
    next.fieldConf[conflict.field] = Math.min(next.fieldConf[conflict.field] ?? 1, 0.4)
  }
  // A balance the reader did not see, or worked out from the order total, is
  // never saved on its own: the row opens for a look instead.
  if (!next.value.trim() || result.value?.suspect) {
    next.amountNote = result.value?.suspect
      ? (result.value.note ?? 'Worked out from the order total — check it against the voucher.')
      : 'The balance was not read on this panel — type what is left on it.'
  }
  next.include = isComplete(next) && !next.duplicate
  return next
}

/** The verification state of one field in a row, for its input border. */
function stateFor(draft: Draft, key: FieldKey): string {
  return checkScanFields(draft).find((entry) => entry.key === key)?.state ?? 'ok'
}

export function ScanDialog({ paste,manual,bulk,initialSource, existingCodes, onClose, onAdd }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [, setElapsed] = useState(0)
  const [pasteNote, setPasteNote] = useState('')
  const [pasteDraft, setPasteDraft] = useState<string|null>(null)
  const [picking, setPicking] = useState('')
  useEffect(() => {
    const reset = () => setPicking('')
    const visible = () => { if(!document.hidden) reset() }
    document.addEventListener('cancel', reset, true)
    window.addEventListener('crate-picker-closed', reset)
    window.addEventListener('focus', reset)
    document.addEventListener('visibilitychange',visible)
    return () => {
      document.removeEventListener('cancel', reset, true)
      window.removeEventListener('crate-picker-closed', reset)
      window.removeEventListener('focus', reset)
      document.removeEventListener('visibilitychange',visible)
    }
  }, [])
  useEffect(() => {
    if (!picking) return
    const timer = window.setTimeout(() => setPicking(''), 6000)
    return () => window.clearTimeout(timer)
  }, [picking])
  function startPicker(e: React.MouseEvent<HTMLInputElement>) {
    if (picking) { e.preventDefault(); return }
    setPasteNote('')
    setPicking(e.currentTarget.hasAttribute('capture') ? 'Opening camera…' : 'Opening photos…')
    feedback('tap')
  }
  const queue = useRef<{ key: string; file: File }[]>([])
  /** Object URLs for picked screenshots, so the reader has a picture to work on
   *  before OCR returns its own copy. Revoked when the dialog closes. */
  const previews = useRef(new Map<string, string>())
  /** The picked file per draft, kept so Retry and a second look work. */
  const pickedFiles = useRef(new Map<string, File>())
  const abortRef = useRef<AbortController | null>(null)
  const running = useRef(false)
  const startedRef = useRef(0)
  const [now, setNow] = useState(0)

  // The reader is a wasm engine; warming it while the person picks files means
  // the first screenshot is not waiting on a cold start.
  useEffect(() => {
    prepareScanner()
  }, [])

  // The picked pictures are only held as object URLs for this dialog's lifetime.
  useEffect(() => {
    const held = previews.current
    return () => {
      abortRef.current?.abort()
      queue.current.length = 0
      held.forEach((url) => URL.revokeObjectURL(url))
      held.clear()
    }
  }, [])

  // Live reporting: while a batch runs, re-render four times a second so the
  // elapsed time and the count of vouchers found keep moving.
  useEffect(() => {
    if (!busy) return
    const id = window.setInterval(() => setNow(performance.now()), 250)
    return () => window.clearInterval(id)
  }, [busy])

  useFocusTrap(dialogRef)

  function setIncludeAll(include: boolean) {
    feedback('tap')
    setDrafts((prev) =>
      prev.map((draft) =>
        draft.status === 'ready' && !draft.duplicate ? { ...draft, include } : draft,
      ),
    )
  }

  async function drain() {
    if (running.current) return
    running.current = true
    setBusy(true)
    const startedAt = performance.now()
    startedRef.current = startedAt
    setNow(startedAt)
    abortRef.current = new AbortController()
    const lanes = Math.max(1, Math.min(scanParallelism(), queue.current.length || 1))
    await Promise.all(Array.from({ length: lanes }, () => lane()))
    abortRef.current = null
    running.current = false
    setBusy(false)
    setElapsed(Math.round(performance.now() - startedAt))
    feedback('success')
  }

  /** Stops the work itself, not just the spinner: the reader is signalled too. */
  function cancel() {
    feedback('tap')
    abortRef.current?.abort()
    queue.current.length = 0
    setDrafts((prev) =>
      prev.map((draft) =>
        draft.status === 'scanning' || draft.status === 'waiting'
          ? {
              ...draft,
              status: 'error',
              include: false,
              stage: null,
              error: 'Cancelled. Retry this file, or paste the text instead.',
            }
          : draft,
      ),
    )
  }

  function retry(draft: Draft) {
    const file = pickedFiles.current.get(draft.key)
    if (!file) return
    feedback('tap')
    queue.current.push({ key: draft.key, file })
    setDrafts((prev) =>
      prev.map((item) =>
        item.key === draft.key
          ? { ...item, status: 'waiting', stage: null, progress: 0, error: undefined }
          : item,
      ),
    )
    void drain()
  }

  function addMissed() {
    feedback('tap')
    counter += 1
    setDrafts((prev) => [
      ...prev,
      {
        ...draftFromFile(new File([], 'Added by hand')),
        key: `manual-${Date.now()}-${counter}`,
        fileName: 'Added by hand',
        status: 'ready',
        progress: 1,
        include: true,
      },
    ])
  }

  async function lane() {
    for (;;) {
      const signal = abortRef.current?.signal
      if (signal?.aborted) return
      const item = queue.current.shift()
      if (!item) return
      const at = performance.now()
      setDrafts((prev) =>
        prev.map((draft) =>
          draft.key === item.key ? { ...draft, status: 'scanning', progress: 0, error: undefined } : draft,
        ),
      )
      let lastPaint = 0
      let lastStage: ScanStage | undefined
      try {
        const result = await scanScreenshot(
          item.file,
          (stage, progress) => {
            const now = performance.now()
            if (signal?.aborted || (lastStage === stage && now - lastPaint < 120 && progress < 1)) return
            lastStage = stage
            lastPaint = now
            setDrafts((prev) =>
              prev.map((draft) =>
                draft.key === item.key ? { ...draft, stage, progress } : draft,
              ),
            )
          },
          { signal },
        )
        setDrafts((prev) => {
          // Every voucher on the page, paired from its own column.
          const pages = result.pages.length > 0 ? result.pages : extractCards(result.text, result.ocrConfidence)
          const [first, ...rest] = pages
          const cropFor = (page: ScanResult) => {
            const amount = page.value?.value
            if (!amount || !result.amountChecks) return undefined
            return result.amountChecks.find((entry) => entry.uncertain && entry.chosen === amount && (entry.pageIndex == null || entry.pageIndex === pages.indexOf(page)))?.crop
          }
          const next = prev.map((draft) =>
            draft.key === item.key
              ? {
                  ...fillDraft(draft, first, at, existingCodes),
                  amountCrop: cropFor(first),
                  timings: {
                    prepare: Math.round(result.timings.prepare),
                    engine: Math.round(result.timings.engine),
                    read: Math.round(result.timings.read),
                  },
                }
              : draft,
          )
          const base = next.find((draft) => draft.key === item.key)
          if (!base || rest.length === 0) return withRepeats(next)
          // Two vouchers on one screenshot ("Voucher 1/2") become two cards.
          return withRepeats([
            ...next,
            ...rest.map((page, index) => ({
              ...fillDraft(base, page, at, existingCodes),
              amountCrop: cropFor(page),
              key: `${base.key}-${index + 2}`,
              fileName: `${base.fileName} · voucher ${index + 2}`,
              timings: base.timings,
            })),
          ])
        })
      } catch (error) {
        const aborted = error instanceof Error && error.name === 'AbortError'
        if (aborted) return
        feedback('error')
        setDrafts((prev) =>
          withRepeats(
            prev.map((draft) =>
              draft.key === item.key
                ? {
                    ...draft,
                    status: 'error',
                    include: false,
                    error: error instanceof Error ? error.message : 'Could not read that image',
                  }
                : draft,
            ),
          ),
        )
      }
      feedback('tick')
    }
  }

  function accept(files: FileList | File[] | null) {
    if (!files || files.length === 0) return
    const images = Array.from(files)
      .filter((file) => file.type.startsWith('image/') || IMAGE_NAME.test(file.name))
      .slice(0, 20)
    if (images.length === 0) return
    mascotEvent({ type: 'file-picked' })
    const fresh = images.map(draftFromFile)
    const pickedAt = performance.now()
    fresh.forEach((draft, index) => {
      previews.current.set(draft.key, URL.createObjectURL(images[index]))
      pickedFiles.current.set(draft.key, images[index])
    })
    setDrafts((prev) => [...prev, ...fresh.map((draft) => ({ ...draft, pickedAt }))])
    queue.current.push(...fresh.map((draft, index) => ({ key: draft.key, file: images[index] })))
    void drain()
  }

  /**
   * Voucher text copied from a store's app or page fills a card instantly, with
   * no OCR: code, PIN, balance and expiry are all read straight from the text.
   */
  function addText(raw: string) {
    const text = raw.trim()
    if (text.length < 6) return false
    const pages = extractCards(text)
    if (!pages.some((page) => page.brand || page.code)) return false
    const startedAt = performance.now()
    const fresh: Draft[] = pages.map((page, index) => {
      counter += 1
      return {
        ...fillDraft(draftFromFile({ name: 'pasted text' } as File), page, startedAt, existingCodes),
        key: `scan-text-${Date.now()}-${counter}`,
        ...(index > 0 ? { fileName: `pasted text (${index + 1}/${pages.length})` } : {}),
      }
    })
    setDrafts((prev) => [...prev, ...fresh])
    setPasteNote('')
    feedback('tick')
    return true
  }

  function pasteText() {
    setPasteNote('')
    if (drafts.length === 0) { paste(); return }
    feedback('tap')
    setPasteDraft('')
  }

  function pick(input: HTMLInputElement) {
    setPicking('')
    setPasteNote('')
    accept(input.files)
    input.value = ''
  }

  // A screenshot copied anywhere on the phone or desktop drops straight in:
  // Cmd/Ctrl+V is often the fastest way to add a voucher.
  const acceptRef = useRef(accept)
  acceptRef.current = accept
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items
      if (!items) return
      const files = Array.from(items)
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter((file): file is File => Boolean(file))
      if (files.length === 0) {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
        const text = event.clipboardData?.getData('text/plain') ?? ''
        if (text.trim().length > 0 && addText(text)) event.preventDefault()
        return
      }
      event.preventDefault()
      const data = new DataTransfer()
      for (const file of files) data.items.add(file)
      acceptRef.current(data.files)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  // Wait until the dialog is mounted. StrictMode cancels the first scheduled pass.
  useEffect(() => {
    if (!initialSource) return
    const timer = window.setTimeout(() => {
      if (typeof initialSource === 'string') addText(initialSource)
      else acceptRef.current([initialSource])
    }, 0)
    return () => window.clearTimeout(timer)
  }, [initialSource])

  function patch(key: string, changes: Partial<Draft>) {
    setDrafts((prev) =>
      prev.map((draft) => (draft.key === key ? { ...draft, ...changes } : draft)),
    )
  }

  /**
   * A value the person typed or corrected counts as read, so a field the reader
   * was unsure about stops asking for a check the moment it is fixed.
   */
  function editField(key: string, field: FieldKey, value: string) {
    setDrafts((prev) =>
      prev.map((draft) => {
        if (draft.key !== key) return draft
        const typed = field === 'value' && Number(value) > 0
        const { amountNote: _cleared, ...rest } = draft
        return {
          ...(typed ? rest : draft),
          [field]: value,
          fieldConf: { ...draft.fieldConf, [field]: 1 },
        }
      }),
    )
  }

  const ready = drafts.filter((draft) => draft.status === 'ready')

  /* The LED face follows the reader itself: reading, found, unsure, duplicate,
     failed. Each value comes from the real drafts, never from a timer. */
  const foundDrafts = ready.length
  const reviewDrafts = ready.filter(
    (draft) => !draft.duplicate && scanVerdict(checkScanFields(draft)) !== 'ok',
  ).length
  const duplicateDrafts = drafts.filter((draft) => draft.duplicate).length
  /* A cancellation is not a failure: it puts the face back on the wallet. */
  const failedDrafts = drafts.filter(
    (draft) => draft.status === 'error' && !/^cancelled/i.test(draft.error ?? ''),
  ).length
  const cancelled = drafts.some(
    (draft) => draft.status === 'error' && /^cancelled/i.test(draft.error ?? ''),
  )
  const reading = drafts.some((draft) => draft.status === 'scanning')

  useEffect(() => {
    if (reading) {
      mascotEvent({ type: 'scan-start' })
      return
    }
    if (cancelled) {
      mascotEvent({ type: 'cleared' })
      return
    }
    if (failedDrafts > 0) mascotEvent({ type: 'failed' })
    else if (duplicateDrafts > 0 && foundDrafts === 0) mascotEvent({ type: 'duplicate' })
    else if (foundDrafts > 0) mascotEvent({ type: 'detected', count: foundDrafts })
    if (reviewDrafts > 0) mascotEvent({ type: 'uncertain' })
  }, [reading, cancelled, failedDrafts, duplicateDrafts, foundDrafts, reviewDrafts])
  const chosen = ready.filter((draft) => draft.include && isComplete(draft))
  /** "Voucher 1/2" on the page, when only one panel made it into the picture. */
  const offscreenGap = drafts.find((draft) => draft.offscreen)?.offscreen
  const needsReview = ready.some(
    (draft) => !draft.duplicate && scanVerdict(checkScanFields(draft)) !== 'ok',
  )
  // DONE only after the reader has actually returned a voucher; while it is
  // still reading the board says SCAN, and an empty finish is an error.
  const board = busy
    ? { text: 'SCAN', tone: 'scan' as const, label: 'Scanning the screenshot' }
    : ready.length === 0
      ? { text: 'ERR', tone: 'error' as const, label: 'Nothing found in that file' }
      : needsReview
        ? { text: 'CHECK', tone: 'review' as const, label: 'Scan finished, some fields need review' }
        : { text: 'DONE', tone: 'done' as const, label: 'Scan finished, vouchers ready' }

  function commit() {
    const cards: GiftCard[] = chosen.map((draft) =>
      newCard({
        brand: draft.brand,
        code: normalizeCode(draft.code),
        pin: draft.pin,
        value: parseAmount(draft.value) ?? 0,
        expiry: draft.expiry,
        category: draft.category,
        note: draft.txn ? `Txn ${draft.txn}` : '',
        image: draft.shot,
        amountUnknown: !draft.value.trim(),
      }),
    )
    onAdd(cards)
  }

  return createPortal(
    <div className="overlay overlay--center" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="dialog dialog--wide scan-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="dialog__head" role="presentation">
          <div className="dialog__headMain">
            <Crato size="xxs" className="dialog__mascot" />
            <div>
              <p className="eyebrow eyebrow--sm">Read the screenshot</p>
              <h2 id="scan-title" className="dialog__title">
                Scan cards
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close the scan dialog"
          >
            <CloseIcon />
          </button>
        </header>

        {picking && <div className="picker-status" role="status">{picking}</div>}
        {drafts.length === 0 ? (
          <div
            className={`scan-drop${dragging ? ' scan-drop--over' : ''}`}
            onDragOver={(event) => {
              if (!Array.from(event.dataTransfer.types).includes('Files')) return
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              accept(event.dataTransfer.files)
            }}
          >
            <span className="scan-graphic"><img src="/props/pink.webp" alt=""/></span>
            <ImageIcon size={26} />
            <span className="scan-drop__title">Scan a voucher</span>
            <span className="scan-drop__hint">
              Keep the code and expiry in frame. Scanning stays on this device. Review the details before saving.
            </span>
            <span className="scan-drop__actions">
              <label className="btn btn--primary btn--sm">
                <ScanIcon size={14} />
                Take a photo
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onClick={startPicker} onChange={(event) => pick(event.currentTarget)}
                />
              </label>
              <label className="btn btn--ghost btn--sm">
                Choose screenshots
                <input
                  className="sr-only"
                  aria-label="Choose screenshots"
                  type="file"
                  accept="image/*"
                  multiple
                  onClick={startPicker} onChange={(event) => pick(event.currentTarget)}
                />
              </label>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => void pasteText()}>
                Paste text
              </button>
            </span>
            {!busy && <div className="fallback-links"><button onClick={()=>{feedback('tap'); manual()}}>Enter manually</button><button onClick={()=>{feedback('tap'); bulk()}}>More imports →</button></div>}
            {pasteNote && <span className="scan-drop__hint field__hint--warn">{pasteNote}</span>}
          </div>
        ) : (
          <>
            <div className="scan-board">
              <FlipDotDisplay text={board.text} tone={board.tone} label={board.label} />
            </div>
            <div className="scan-summary" role="status">
              <span>
                {busy
                  ? `Reading ${Math.min(drafts.length, ready.length + 1)} of ${drafts.length} · ${
                      startedRef.current
                        ? Math.max(0, (now - startedRef.current) / 1000).toFixed(1)
                        : '0.0'
                    }s · ${ready.length} found`
                  : `${(() => {
                      // A file's own draft keeps the plain key; extra vouchers
                      // split off it carry "-2", "-3". Waiting and errored
                      // files are not results yet, so neither counts.
                      // One picture can hold two vouchers, so count the files
                      // that produced cards, not the drafts: a file whose
                      // panels split off carries "-2", "-3" in its key.
                      const shots = new Set(
                        drafts
                          .filter(
                            (draft) =>
                              draft.status === 'ready' ||
                              draft.status === 'scanning' ||
                              draft.duplicate ||
                              draft.repeat,
                          )
                          // Extra vouchers split off one file are named
                          // "<file> · voucher 2", so group by the file itself.
                          .map((draft) => draft.fileName.replace(/\s*·\s*voucher\s*\d+$/, '')),
                      ).size
                      const review = drafts.filter(
                        (draft) => draft.status === 'ready' && !draft.duplicate && scanVerdict(checkScanFields(draft)) !== 'ok',
                      ).length
                      const found = drafts.filter((draft) => draft.status === 'ready').length
                      return `${shots} image${shots === 1 ? '' : 's'} · ${found} voucher${found === 1 ? '' : 's'} found · ${review} need${review === 1 ? 's' : ''} review`
                    })()}`}
              </span>
              {!busy && ready.length > 0 && (
                <span className="scan-summary__verify">
                  <button type="button" className="scan-bulk" onClick={addMissed}>
                    Add missed voucher
                  </button>
                </span>
              )}
              {busy && (
                <span className="scan-summary__bulk">
                  <button type="button" className="scan-bulk" onClick={cancel}>
                    Cancel reading
                  </button>
                </span>
              )}
              {busy && now - startedRef.current > 8000 && (
                <span className="scan-summary__note">
                  The reader is still working on this file. You can cancel and paste the text instead.
                </span>
              )}
              {!busy && ready.length > 1 && (
                <span className="scan-summary__bulk">
                  <button
                    type="button"
                    className="scan-bulk"
                    onClick={() => setIncludeAll(true)}
                  >
                    Include all
                  </button>
                  <button
                    type="button"
                    className="scan-bulk"
                    onClick={() => setIncludeAll(false)}
                  >
                    Include none
                  </button>
                </span>
              )}
            </div>

            {!busy && offscreenGap && (
              <div className="scan-offscreen" role="status">
                <p>
                  <strong>
                    {offscreenGap.found} of {offscreenGap.expected} vouchers visible.
                  </strong>{' '}
                  Another voucher may be offscreen — add the next screenshot and it is read as its own card.
                </p>
                <label className="btn btn--ghost btn--sm">
                  Add the next screenshot
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/*"
                    multiple
                    onClick={startPicker} onChange={(event) => pick(event.currentTarget)}
                  />
                </label>
              </div>
            )}

            <ul className="scan-list">
              {drafts.map((draft) => (
                <li key={draft.key} className={`scan-item scan-item--${draft.status}`}>
                  <div className="scan-item__head">
                    <BrandLogo brand={draft.brand || 'Gift card'} size={36} />
                    <div className="scan-item__ident">
                      <p className="scan-item__name">
                        {draft.brand || (draft.status === 'ready' ? 'Unknown company' : draft.fileName)}
                      </p>
                      <p className="scan-item__meta">
                        {draft.status === 'waiting' && 'In the queue'}
                        {draft.status === 'scanning' &&
                          (draft.stage === 'reading'
                            ? `Reading the voucher · ${startedRef.current ? Math.max(0, (now - startedRef.current) / 1000).toFixed(1) : '0.0'}s`
                            : draft.stage === 'preparing'
                              ? `Turning and shrinking the picture · ${(
                                  (now - (draft.pickedAt ?? now)) / 1000
                                ).toFixed(1)}s`
                              : `Starting the reader · ${((now - (draft.pickedAt ?? now)) / 1000).toFixed(1)}s`)}
                        {draft.status === 'ready' && draft.duplicate && 'Already on your shelf'}
                        {draft.status === 'ready' && !draft.duplicate && draft.repeat && 'Repeated in this import'}
                        {draft.status === 'ready' &&
                          !draft.duplicate &&
                          !draft.repeat &&
                          `${
                            scanVerdict(checkScanFields(draft)) === 'ok'
                              ? 'Ready to save'
                              : 'Check the flagged fields'
                          }${draft.timings ? ` · photo ${(draft.timings.prepare / 1000).toFixed(1)}s, reader ${(draft.timings.engine / 1000).toFixed(1)}s, read ${(draft.timings.read / 1000).toFixed(1)}s` : draft.ms > 0 ? ` · ${(draft.ms / 1000).toFixed(1)}s` : ''}${
                            draft.pin ? ' · PIN read' : ' · no PIN read'
                          }`}
                        {draft.status === 'error' && draft.error}
                      </p>
                    </div>
                  </div>

                  {draft.status === 'scanning' && (
                    <div className="scan-frame" aria-hidden="true">
                      {previews.current.get(draft.key) && (
                        <img
                          className="scan-frame__shot"
                          src={previews.current.get(draft.key)}
                          alt=""
                          width={320}
                          height={104}
                        />
                      )}
                      <span className="scan-frame__corner scan-frame__corner--tl" />
                      <span className="scan-frame__corner scan-frame__corner--tr" />
                      <span className="scan-frame__corner scan-frame__corner--bl" />
                      <span className="scan-frame__corner scan-frame__corner--br" />
                      <span className="scan-frame__line" />
                    </div>
                  )}

                  {draft.status === 'error' && (
                    <div className="scan-item__recover">
                      {pickedFiles.current.get(draft.key) && (
                        <button type="button" className="btn btn--ghost btn--sm" onClick={() => retry(draft)}>
                          Retry this file
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => void pasteText()}
                      >
                        Paste text instead
                      </button>
                    </div>
                  )}

                  {draft.status === 'ready' && (
                    <div className="scan-item__fields">
                      <label className="scan-field scan-field--wide">
                        <span className="scan-field__label">Company</span>
                        <input
                          className="scan-input"
                          value={draft.brand}
                          placeholder="Company"
                          data-check={stateFor(draft, 'brand')}
                          onChange={(event) => editField(draft.key, 'brand', event.target.value)}
                        />
                      </label>
                      <label className="scan-field">
                        <span className="scan-field__label">Balance (₹)</span>
                        <input
                          className="scan-input"
                          value={draft.value}
                          placeholder="₹"
                          inputMode="numeric"
                          data-check={stateFor(draft, 'value')}
                          onChange={(event) =>
                            editField(draft.key, 'value', event.target.value.replace(/[^0-9]/g, ''))
                          }
                        />
                      </label>
                      <label className="scan-field">
                        <span className="scan-field__label">Expiry</span>
                        <input
                          className="scan-input"
                          type="date"
                          value={draft.expiry}
                          data-check={stateFor(draft, 'expiry')}
                          onChange={(event) => editField(draft.key, 'expiry', event.target.value)}
                        />
                      </label>
                      {draft.amountCrop && (
                        <div className="scan-crop">
                          <img src={draft.amountCrop} alt="The amount as printed on the voucher" />
                          <p>
                            <strong>Read twice.</strong> Check this amount against the crop, then edit the field if
                            needed.
                          </p>
                        </div>
                      )}
                      {draft.expiryCrop && (
                        <div className="scan-crop scan-crop--date">
                          <img src={draft.expiryCrop} alt="The expiry line as printed on the voucher" />
                          <p>
                            <strong>{draft.expiryDisagrees ? 'Reads disagreed.' : 'The printed date.'}</strong>{' '}
                            {draft.expiryDisagrees
                              ? 'The magnified reads saw more than one date — pick the day from the crop.'
                              : 'Compare this with the day field before saving.'}
                          </p>
                        </div>
                      )}
                      <label className="scan-field scan-field--wide">
                        <span className="scan-field__label">Code</span>
                        <input
                          className="scan-input scan-input--mono"
                          value={draft.code}
                          placeholder="Code"
                          spellCheck={false}
                          data-check={stateFor(draft, 'code')}
                          onChange={(event) => editField(draft.key, 'code', event.target.value)}
                        />
                      </label>
                      <label className="scan-field">
                        <span className="scan-field__label">PIN</span>
                        <input
                          className="scan-input scan-input--mono"
                          value={draft.pin}
                          placeholder="Not read"
                          inputMode="numeric"
                          maxLength={pinLength(draft.brand).max}
                          data-check={stateFor(draft, 'pin')}
                          onChange={(event) =>
                            editField(
                              draft.key,
                              'pin',
                              event.target.value
                                .replace(/[^0-9]/g, '')
                                .slice(0, pinLength(draft.brand).max),
                            )
                          }
                        />
                      </label>
                      <label className="scan-field">
                        <span className="scan-field__label">Shelf</span>
                        <select
                          className="scan-input"
                          value={draft.category}
                          onChange={(event) =>
                            patch(draft.key, { category: event.target.value as Category })
                          }
                        >
                          {CATEGORIES.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  )}

                  {draft.status === 'ready' && (
                    <label
                      className={`scan-pick${draft.include ? ' is-on' : ''}${
                        draft.duplicate ? ' is-locked' : ''
                      }`}
                    >
                      <input
                        className="scan-pick__input"
                        type="checkbox"
                        checked={draft.include}
                        disabled={draft.duplicate || !isComplete(draft)}
                        onChange={(event) => patch(draft.key, { include: event.target.checked })}
                      />
                      <span className="scan-pick__box" aria-hidden="true">
                        ✓
                      </span>
                      <span className="scan-pick__text">
                        <strong>Save this card</strong>
                        <span>
                          {draft.duplicate
                            ? 'Already on your shelf'
                            : !draft.value.trim()
                              ? 'Needs a balance — type it above'
                              : draft.include
                                ? `Adds ₹${draft.value} to ${draft.category}`
                                : 'Left out of this import'}
                        </span>
                      </span>
                    </label>
                  )}

                  {draft.status === 'ready' && draft.amountNote && (
                    <p className="scan-amount-note">{draft.amountNote}</p>
                  )}

                  {draft.status === 'ready' && (draft.conflicts?.length ?? 0) > 0 && (
                    <div className="scan-flag">
                      <p className="scan-flag__head">
                        {(draft.conflicts?.length ?? 0) === 1
                          ? 'One labelled field needs a look'
                          : `${draft.conflicts?.length} labelled fields need a look`}
                      </p>
                      <ul className="scan-flag__list">
                        {(draft.conflicts ?? []).map((conflict) => (
                          <li key={`${conflict.field}-${conflict.note}`} className="scan-flag__row">
                            <span className="scan-flag__field">
                              {conflict.field === 'pin' ? 'PIN' : 'Code'}
                            </span>
                            <span className="scan-flag__note">{conflict.note}</span>
                            {conflict.crop && (
                              <img
                                src={conflict.crop}
                                alt={`The ${conflict.field === 'pin' ? 'PIN' : 'code'} line as printed on the voucher`}
                                loading="lazy"
                              />
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {draft.status === 'ready' && (
                    <div className="scan-check" data-verdict={scanVerdict(checkScanFields(draft))}>
                      <ul className="scan-check__chips">
                        {checkScanFields(draft).map((entry) => (
                          <li key={entry.key} className="scan-chip" data-state={entry.state}>
                            <span className="scan-chip__mark" aria-hidden="true">
                              {stateMark(entry.state)}
                            </span>
                            {entry.label}
                            <span className="sr-only">: {entry.note}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="scan-check__note">{scanNote(checkScanFields(draft))}</p>
                      {draft.shot && (
                        <details className="scan-shot">
                          <summary>Check against the screenshot</summary>
                          <img src={draft.shot} alt={`Source screenshot ${draft.fileName}`} loading="lazy" />
                        </details>
                      )}
                    </div>
                  )}

                  {draft.status === 'ready' && draft.text.trim() !== '' && (
                    <details className="scan-text">
                      <summary>Text read</summary>
                      <pre>{draft.text}</pre>
                    </details>
                  )}
                </li>
              ))}
            </ul>

            <div className="scan-actions">
              <label className="btn btn--ghost btn--sm">
                <ScanIcon size={14} />
                Take a photo
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onClick={startPicker} onChange={(event) => pick(event.currentTarget)}
                />
              </label>
              <label className="btn btn--ghost btn--sm">
                Add more
                <input
                  className="sr-only"
                  type="file"
                  accept="image/*"
                  multiple
                  onClick={startPicker} onChange={(event) => pick(event.currentTarget)}
                />
              </label>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => void pasteText()}>
                Paste text
              </button>
              <span className="scan-actions__spacer" />
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                Close
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={commit}
                disabled={chosen.length === 0}
              >
                <PlusIcon size={16} />
                {chosen.length === 0
                  ? 'Add cards'
                  : `Add ${chosen.length} ${chosen.length === 1 ? 'card' : 'cards'}`}
              </button>
            </div>
            {pasteDraft !== null && <div className="scan-paste">
              <textarea autoFocus aria-label="Voucher text" placeholder="Touch and hold to paste voucher text" rows={4}
                value={pasteDraft} onChange={e=>{setPasteDraft(e.target.value);setPasteNote('')}} />
              <button className="btn" type="button" onClick={()=>{if(addText(pasteDraft))setPasteDraft(null);else setPasteNote('Check the brand and voucher code.')}}>Read text</button>
              <button className="btn btn--ghost" type="button" onClick={()=>{setPasteDraft(null);setPasteNote('')}}>Cancel</button>
            </div>}
            {pasteNote && <p className="field__hint field__hint--warn">{pasteNote}</p>}
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}
