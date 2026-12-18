import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { GiftCard, Language } from '../types'
import { CATEGORIES } from '../types'
import { money } from '../lib/cards'
import { parseAmount, toPaise } from '../lib/money'
import { feedback } from '../lib/feedback'
import { draftToCard, maskCode, summarize } from '../lib/voucherImport'
import { RecordingImport } from './RecordingImport'
import type { Draft, ImportStatus } from '../lib/voucherImport'
import { EXAMPLE_TEXT, classify, parseVoucherText } from '../lib/voucherImport'
import { readHistory } from '../lib/importHistory'
import { GiftTagDoodle, StampDoodle } from './Doodles'
import { ImportArt } from './ImportArt'

import { mascotEvent } from '../lib/mascotState'
import type { ImportRecord } from '../lib/importHistory'
import type { Translate } from '../lib/i18n'
import { UploadCard } from './UploadCard'

const DAY = (iso: string) => {
  if (!iso) return ''
  const date = new Date(`${iso}T00:00:00`)
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' })
}

function copyFor(lang: Language) {
  const hi = lang === 'hi'
  return {
    title: hi ? 'वाउचर जोड़ें' : 'Import vouchers',
    sub: hi
      ? 'चुनें कि वाउचर कैसे जोड़ने हैं।'
      : 'Choose how to add your vouchers.',
    paste: hi ? 'वाउचर की लिस्ट पेस्ट करें' : 'Paste a voucher list',
    pasteHint: hi
      ? 'नंबर वाली लिस्ट, खाली लाइन से अलग ब्लॉक, टेबल या CSV — सब चलता है।'
      : 'Numbered lists, blank-line blocks, tables and CSV all work.',
    scan: hi ? 'स्क्रीनशॉट पढ़ें' : 'Read screenshots',
    scanHint: hi ? 'एक या एक साथ कई — इसी डिवाइस पर पढ़े जाते हैं।' : 'One or many at once — read on this device.',
    manual: hi ? 'खुद भरें' : 'Add manually',
    manualHint: hi ? 'एक वाउचर के लिए सबसे तेज़।' : 'Fastest for a single voucher.',
    record: hi ? 'स्क्रीन रिकॉर्डिंग' : 'Screen recording',
    recordHint: hi
      ? 'एक स्क्रॉल में कई वाउचर — फ़ोन पर ही पढ़ी जाती है।'
      : 'One scroll, many vouchers — read on this phone.',
    videoNote: hi
      ? 'रिकॉर्डिंग से फ़्रेम छाँटकर फिर पढ़े जाते हैं; धुंधले और दोहराए फ़्रेम अपने आप छूट जाते हैं.'
      : 'Frames are picked out of the recording before reading; repeats and blurry frames are skipped.',
    back: hi ? 'वापस' : 'Back',
    read: hi ? 'लिस्ट पढ़ें' : 'Read the list',
    example: hi ? 'नमूना देखें' : 'See an example',
    copyExample: hi ? 'नमूना कॉपी करें' : 'Copy example',
    copied: hi ? 'कॉपी हो गया' : 'Copied',
    placeholder: hi
      ? 'यहाँ वाउचर की लिस्ट चिपकाएँ…'
      : 'Paste the voucher list here…',
    file: hi ? 'TXT या CSV फ़ाइल चुनें' : 'Choose a TXT or CSV file',
    readError: hi ? 'इसमें कोई वाउचर नहीं मिला।' : 'No vouchers found in that.',
    ready: hi ? 'तैयार' : 'Ready',
    review: hi ? 'जाँचें' : 'Needs review',
    duplicate: hi ? 'पहले से सहेजा' : 'Already saved',
    dupBatch: hi ? 'इसी बैच में दोबारा' : 'Duplicate in this batch',
    dupWallet: hi ? 'बटुए में पहले से' : 'Already in wallet',
    conflict: hi ? 'टकराव' : 'Conflicts',
    skipped: hi ? 'छोड़े गए' : 'Skipped',
    all: hi ? 'सभी' : 'All',
    saveReady: (count: number) => (hi ? `${count} तैयार सहेजें` : `Save ${count} ready`),
    saveNone: hi ? 'कोई तैयार नहीं' : 'Nothing ready yet',
    skip: hi ? 'छोड़ें' : 'Skip',
    restore: hi ? 'वापस लाएँ' : 'Bring back',
    fix: hi ? 'सुधारें' : 'Fix',
    looksRight: hi ? 'सही है' : 'Looks right',
    done: hi ? 'हो गया' : 'Done',
    close: hi ? 'बंद करें' : 'Close',
    reveal: hi ? 'कोड दिखाएँ' : 'Show code',
    hide: hi ? 'छिपाएँ' : 'Hide',
    brand: hi ? 'दुकान' : 'Merchant',
    code: hi ? 'कोड' : 'Code',
    pin: hi ? 'पिन' : 'PIN',
    value: hi ? 'मूल राशि' : 'Value',
    balance: hi ? 'बाकी राशि' : 'Balance',
    expiry: hi ? 'एक्सपायरी' : 'Expiry',
    source: hi ? 'स्रोत' : 'Source',
    noExpiry: hi ? 'कोई एक्सपायरी नहीं' : 'No expiry',
    notRecorded: hi ? 'दर्ज नहीं' : 'Not recorded',
    savedLine: (saved: number, skipped: number, review: number) =>
      hi
        ? `${saved} सहेजे · ${skipped} छोड़े · ${review} जाँच बाकी`
        : `${saved} saved · ${skipped} skipped · ${review} left to review`,
    continueReview: hi ? 'जाँच जारी रखें' : 'Continue review',
    history: hi ? 'आयात इतिहास' : 'Import history',
    undo: hi ? 'इस बैच को हटाएँ' : 'Undo this batch',
    undoDone: (count: number) => (hi ? `${count} हटाए गए` : `${count} removed`),
    empty: hi ? 'अभी कोई आयात नहीं' : 'No imports yet',
    viewShelf: hi ? 'शेल्फ पर देखें' : 'View on Shelf',
    checkReview: (count: number) =>
      hi ? `${count} अस्पष्ट एंट्री जाँचें` : `Check ${count} unclear ${count === 1 ? 'entry' : 'entries'}`,
    reading: hi ? 'इसी डिवाइस पर पढ़ रहे हैं' : 'Reading on this device',
    removeFile: hi ? 'फ़ाइल हटाएँ' : 'Remove file',
  }
}

type FilterKey = 'all' | 'ready' | 'review' | 'dupBatch' | 'dupWallet' | 'conflict' | 'skipped'

export function ImportVouchers({
  cards,
  language,
  reduceMotion = false,
  t,
  initialDrafts,
  startOnPaste,
  onClose,
  onSaved,
  onUndo,
  onManual,
  onScan,
  onViewShelf,
}: {
  cards: GiftCard[]
  language: Language
  reduceMotion?: boolean
  t: Translate
  initialDrafts?: Draft[]
  /** Open straight on the paste editor, skipping the method chooser. */
  startOnPaste?: boolean
  onClose: () => void
  onSaved: (cards: GiftCard[], record: ImportRecord, pending: Draft[]) => Promise<boolean>
  onUndo: (record: ImportRecord) => void
  onManual: () => void
  onScan: () => void
  /** Jump to the shelf after a save, with the new vouchers in place. */
  onViewShelf?: () => void
}) {
  const c = copyFor(language)
  const loadedPending = useMemo(() => readHistory(), [])
  const [step, setStep] = useState<'choose' | 'paste' | 'record' | 'review' | 'saved' | 'history'>(
    initialDrafts && initialDrafts.length > 0 ? 'review' : startOnPaste ? 'paste' : 'choose',
  )
  const [text, setText] = useState('')
  const [rows, setRows] = useState<Draft[]>(initialDrafts ?? [])

  /* The import sheet's face reads the parsed rows themselves: found, unsure,
     duplicate. Nothing here fires until a real row exists. */
  useEffect(() => {
    if (step !== 'review' || rows.length === 0) return
    const readyRows = rows.filter((row) => row.status === 'ready')
    if (readyRows.length > 0) mascotEvent({ type: 'detected', count: readyRows.length })
    if (rows.some((row) => row.dupKind)) mascotEvent({ type: 'duplicate' })
    if (readyRows.some((row) => !row.confirmed && row.problems.length > 0)) {
      mascotEvent({ type: 'uncertain' })
    }
  }, [rows, step])

  /* Leaving without saving is not an outcome: the face goes back to the wallet
     it is actually looking at instead of holding "found". */
  const dismiss = useCallback(() => {
    mascotEvent({ type: 'cleared' })
    onClose()
  }, [onClose])
  const [error, setError] = useState('')
  const [pickedFile, setPickedFile] = useState<{ name: string; size: number } | null>(null)
  const [readingFile, setReadingFile] = useState(false)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [editing, setEditing] = useState<string | null>(null)
  const [showExample, setShowExample] = useState(false)
  const [copied, setCopied] = useState('')
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [result, setResult] = useState<{ saved: number; skipped: number; review: number } | null>(null)
  const [history, setHistory] = useState<ImportRecord[]>(loadedPending)
  const dialog = useRef<HTMLDivElement>(null)
  const firstField = useRef<HTMLTextAreaElement>(null)
  const saving = useRef(false)

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    const focusable = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null)
    focusable()[0]?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    node.addEventListener('keydown', onKey)
    return () => node.removeEventListener('keydown', onKey)
  }, [onClose, step])

  useEffect(() => {
    if (step === 'paste') firstField.current?.focus()
  }, [step])

  const counts = summarize(rows)
  const unclassified = useMemo(
    () => rows.filter((row) => row.status === 'review' || row.status === 'conflict'),
    [rows],
  )

  // Prepare pasted text after paint. Keep it in this sheet only. Reclassify
  // against the current wallet at review time, even when a parse is reused.
  const prepared=useRef<{value:string;batch:ReturnType<typeof parseVoucherText>}|null>(null)
  useEffect(()=>{
    prepared.current=null
    if(step!=='paste'||text.length<12||text.length>250000)return
    const timer=window.setTimeout(()=>{
      prepared.current={value:text,batch:parseVoucherText(text)}
    },100)
    return ()=>window.clearTimeout(timer)
  },[step,text])

  function readText(value: string) {
    const batch = prepared.current?.value===value ? prepared.current.batch : parseVoucherText(value)
    if (batch.rows.length === 0) {
      setError(c.readError)
      setRows([])
      return
    }
    setError(batch.note)
    setRows(classify(batch.rows, cards))
    setFilter('all')
    setStep('review')
    feedback('open')
  }

  /**
   * A recording arrives as the same labelled blocks a pasted list uses, plus
   * one set of "read on one frame" notes per voucher; the notes land on the
   * matching row so the doubtful field is named on the row itself.
   */
  function readRecordingText(value: string, notes: string[][]) {
    const batch = parseVoucherText(value)
    if (batch.rows.length === 0) {
      setError(c.readError)
      setRows([])
      return
    }
    const tagged = batch.rows.map((row, index) => {
      const extra = notes[index] ?? []
      if (extra.length === 0) return row
      return { ...row, problems: [...row.problems, ...extra] }
    })
    setText(value)
    setError('')
    const classified = classify(tagged,cards)
    const count = classified.filter(
      (row) => row.status === 'ready' || row.status === 'review',
    ).length
    setRows(classified)
    setFilter('all')
    setStep('review')
    feedback('open')
    if (count > 0) {
      setError(
        language === 'hi'
          ? `${count} वाउचर रिकॉर्डिंग से पढ़े गए — जाँच के बाद सेव करें।`
          : `${count} ${count === 1 ? 'voucher' : 'vouchers'} read from the recording — check them, then save.`,
      )
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return
    let raw:string
    try {raw=await file.text()} catch {setError(c.readError);return}
    setText(raw)
    readText(raw)
  }

  async function copyExample() {
    try {
      await navigator.clipboard.writeText(EXAMPLE_TEXT)
      setCopied('example')
      feedback('copy')
      window.setTimeout(() => setCopied(''), 1600)
    } catch {
      setError(language === 'hi' ? 'कॉपी नहीं हुआ' : 'Could not copy')
    }
  }

  function update(id: string, patch: Partial<Draft>) {
    const next = rows.map((row) => {
      if (row.id !== id) return row
      const merged = { ...row, ...patch, confirmed:false }
      if (patch.code !== undefined) merged.codeNormalized = patch.code.toUpperCase().replace(/[^A-Z0-9]/g, '')
      merged.problems = row.problems
      return merged
    })
    setRows(classify(next, cards))
  }

  function setStatus(id: string, status: ImportStatus) {
    const next = rows.map((row) => {
      if (row.id !== id) return row
      if (status === 'skipped') return { ...row, status, confirmed: false }
      return { ...row, status: 'ready' as ImportStatus, confirmed: true }
    })
    setRows(classify(next, cards))
    feedback('tap')
  }

  async function saveAll() {
    if (saving.current) return
    const ready = rows.filter((row) => row.status === 'ready')
    if (ready.length === 0) return
    saving.current = true
    const batchId = `imp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
    const fresh = ready.map((row) => draftToCard(row, batchId))
    const record: ImportRecord = {
      id: batchId,
      at: new Date().toISOString(),
      label: 'Imported list',
      saved: fresh.length,
      skipped: rows.filter((row) => row.status === 'skipped').length,
      review: rows.filter((row) => row.status === 'review' || row.status === 'conflict').length,
      total: rows.length,
      cards: fresh.map((card) => ({
        id: card.id,
        brand: card.brand,
        code: card.code,
        pin: card.pin,
        value: card.value,
      })),
      undone: 0,
    }
    const pending = rows.filter((row) => row.status === 'review' || row.status === 'conflict')
    if(!await onSaved(fresh,record,pending)){
      saving.current=false
      setError('Not saved. Keep this list and retry after checking device storage.')
      return
    }
    setRows((list) => list.map((row) => (row.status === 'ready' ? { ...row, status: 'duplicate' } : row)))
    setResult({ saved: fresh.length, skipped: record.skipped, review: pending.length })
    setHistory((list) => [record, ...list])
    feedback('success')
    setStep('saved')
    // Nothing left to review means the job is done: land back on the wallet,
    // where the new total and the "2 cards saved" toast are, instead of
    // leaving a saved summary sitting on top of the balance it just changed.
    if (pending.length === 0) {
      window.setTimeout(() => onClose(), 450)
    }
    window.setTimeout(() => {
      saving.current = false
    }, 600)
  }

  const visible = rows.filter((row) => {
    if (filter === 'all') return true
    if (filter === 'dupBatch') return row.status === 'duplicate' && row.dupKind === 'batch'
    if (filter === 'dupWallet') return row.status === 'duplicate' && row.dupKind !== 'batch'
    return row.status === filter
  })

  /** Same five meanings as the summary pills and the row tags, in one order. */
  const groups: { key: FilterKey; label: string; count: number }[] = [
    { key: 'ready', label: c.ready, count: counts.ready },
    { key: 'review', label: c.review, count: counts.review },
    { key: 'dupBatch', label: c.dupBatch, count: counts.dupBatch },
    { key: 'dupWallet', label: c.dupWallet, count: counts.dupWallet },
    { key: 'conflict', label: c.conflict, count: counts.conflict },
    { key: 'skipped', label: c.skipped, count: counts.skipped },
  ]

  return createPortal(
    <div className="import" role="dialog" aria-modal="true" aria-label={c.title}>
      <div className="import__stage" ref={dialog} onMouseDown={(event) => event.stopPropagation()}>
        <header className="import__head">
          <div className="import__headMain">
            <img className="sheet-prop" src="/props/tickets.webp" alt=""/>
            <div>
              <p className="import__eyebrow">{language === 'hi' ? 'स्टिकर एल्बम' : 'Sticker album'}</p>
              <h2 className="import__title">{c.title}</h2>
              <p className="import__sub">{c.sub}</p>
            </div>
          </div>
          <button type="button" className="iconbtn" onClick={dismiss} aria-label={c.close}>
            ✕
          </button>
        </header>

        {step === 'choose' && (
          <div className="import__choices">
            <button
              type="button"
              className="import__choice import__choice--primary"
              onClick={() => {
                setStep('paste')
                feedback('tap')
              }}
            >
              <span className="import__choiceIcon" aria-hidden="true">
                <ImportArt kind="paste" />
              </span>
              <span className="import__choiceText">
                <strong>{c.paste}</strong>
                <span className="import__choiceHint">{c.pasteHint}</span>
              </span>
            </button>
            <button type="button" className="import__choice" onClick={onScan}>
              <span className="import__choiceIcon" aria-hidden="true">
                <ImportArt kind="photo" />
              </span>
              <span className="import__choiceText">
                <strong>{c.scan}</strong>
                <span className="import__choiceHint">{c.scanHint}</span>
              </span>
            </button>
            <button
              type="button"
              className="import__choice"
              onClick={() => {
                setStep('record')
                feedback('tap')
              }}
            >
              <span className="import__choiceIcon" aria-hidden="true">
                <ImportArt kind="video" />
              </span>
              <span className="import__choiceText">
                <strong>{c.record}</strong>
                <span className="import__choiceHint">{c.recordHint}</span>
              </span>
            </button>
            <button type="button" className="import__choice" onClick={onManual}>
              <span className="import__choiceIcon" aria-hidden="true">
                <ImportArt kind="manual" />
              </span>
              <span className="import__choiceText">
                <strong>{c.manual}</strong>
                <span className="import__choiceHint">{c.manualHint}</span>
              </span>
            </button>
            <p className="import__muted">{c.videoNote}</p>
            {unclassified.length > 0 && (
              <button type="button" className="btn btn--ghost" onClick={() => setStep('review')}>
                {c.continueReview} · {unclassified.length}
              </button>
            )}
            <button type="button" className="import__link" onClick={() => setStep('history')}>
              {c.history}
            </button>
          </div>
        )}

        {step === 'record' && (
          <div className="import__record">
            <div className="import__actions import__actions--top">
              <button type="button" className="btn btn--ghost" onClick={() => setStep('choose')}>
                {c.back}
              </button>
            </div>
            <RecordingImport
              language={language}
              onReady={readRecordingText}
              onPickPaste={() => setStep('paste')}
              onPickScan={onScan}
            />
          </div>
        )}

        {step === 'paste' && (
          <div className="import__paste">
            <label className="import__label" htmlFor="import-text">
              {language === 'hi' ? 'वाउचर टेक्स्ट' : 'Voucher text'}
            </label>
            <p className="setting-note">{language==='hi'?'हर वाउचर के बीच एक खाली लाइन रखें। टेबल में कॉलम का नाम ज़रूर दें।':'Separate vouchers with a blank line or include column names in any order.'}</p>
            <code style={{display:'block',whiteSpace:'pre-wrap',fontSize:13,marginBottom:10}}>Brand | Code | PIN | Amount | Expiry</code>
            <p className="paste-tip">{language==='hi'?'नीचे दबाकर रखें और पेस्ट करें।':'Touch and hold the field below, then tap Paste.'}</p>
            <textarea
              autoCapitalize="off" autoCorrect="off" autoComplete="off"
              id="import-text"
              ref={firstField}
              className="import__text bulk__textarea"
              onPaste={event => { if (event.clipboardData.getData("text/plain")) feedback("tick") }}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) readText(text)
              }}
              placeholder={c.placeholder}
              rows={8}
              spellCheck={false}
            />
            <div className="import__row">
              <label className="btn btn--ghost import__file">
                {c.file}
                <input
                  type="file"
                  accept=".txt,.csv,.tsv,text/plain,text/csv"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.currentTarget.value = ''
                    if (!file) return
                    setPickedFile({ name: file.name, size: file.size })
                    setReadingFile(true)
                    void Promise.resolve(onFile(file)).finally(() => setReadingFile(false))
                  }}
                />
              </label>
              <button type="button" className="btn btn--ghost" onClick={() => void copyExample()}>
                {c.copyExample}
              </button>
              <button type="button" className="import__link" onClick={() => setShowExample((value) => !value)}>
                {c.example}
              </button>
            </div>
            {pickedFile && (
              <UploadCard
                name={pickedFile.name}
                size={pickedFile.size}
                state={readingFile ? 'reading' : 'done'}
                reduceMotion={reduceMotion}
                onCancel={() => {
                  setPickedFile(null)
                  setReadingFile(false)
                }}
                t={t}
              />
            )}
            {showExample && (
              <pre className="import__example" aria-label={c.example}>
                {EXAMPLE_TEXT}
              </pre>
            )}
            {copied === 'example' && (
              <p className="import__ok" role="status">
                {c.copied}
              </p>
            )}
            {error && (
              <p className="import__warn" role="alert">
                {error}
              </p>
            )}
            <div className="import__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setStep('choose')}>
                {c.back}
              </button>
              <button type="button" className="btn btn--solid" onClick={() => readText(text)} disabled={!text.trim()}>
                {c.read}
              </button>
            </div>
          </div>
        )}

        {(step === 'review' || step === 'saved') && (
          <div className="import__review">
            <div className="import__summary" role="status" aria-live="polite">
              <span className="import__pill import__pill--ready">
                {counts.ready} {c.ready}
              </span>
              <span className="import__pill import__pill--review">
                {counts.review} {c.review}
              </span>
              {counts.dupBatch > 0 && (
                <span className="import__pill import__pill--dup">
                  {counts.dupBatch} {c.dupBatch}
                </span>
              )}
              {counts.dupWallet > 0 && (
                <span className="import__pill import__pill--dup">
                  {counts.dupWallet} {c.dupWallet}
                </span>
              )}
              <span className="import__pill import__pill--conflict">
                {counts.conflict} {c.conflict}
              </span>
              {counts.skipped > 0 && (
                <span className="import__pill">
                  {counts.skipped} {c.skipped}
                </span>
              )}
            </div>

            {counts.review > 0 && (
              <button
                type="button"
                className="btn btn--ghost import__check"
                onClick={() => setFilter('review')}
              >
                {c.checkReview(counts.review)}
              </button>
            )}

            {pickedFile && (
              <p className="import__fileChip">
                <span className="import__fileChipIcon" aria-hidden="true" />
                {pickedFile.name} · {rows.length} {language === 'hi' ? 'वाउचर' : 'vouchers'}
              </p>
            )}

            {step === 'saved' && result && (
              <div className="import__done">
                <p className="import__doneTitle" role="status">
                  {c.savedLine(result.saved, result.skipped, result.review)}
                </p>
                <span className="import__burst" aria-hidden="true" />
                <GiftTagDoodle className="import__tag" />
                <span className="import__stampWord" aria-hidden="true">
                  {language === 'hi' ? 'सेव ✓' : 'Saved ✓'}
                </span>
                <StampDoodle className="import__stamp" />
                <div className="import__doneActions">
                  <button type="button" className="btn btn--primary" onClick={onViewShelf ?? onClose}>
                    {c.viewShelf}
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={onClose}>
                    {c.close}
                  </button>
                </div>
              </div>
            )}

            <div className="import__filters" role="group" aria-label={language === 'hi' ? 'समूह' : 'Groups'}>
              <button
                type="button"
                className={`chip ${filter === 'all' ? 'is-on' : ''}`}
                aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}
              >
                {c.all} · {rows.length}
              </button>
              {groups
                .filter((group) => group.count > 0 || filter === group.key)
                .map((group) => (
                  <button
                    key={group.key}
                    type="button"
                    className={`chip ${filter === group.key ? 'is-on' : ''}`}
                    aria-pressed={filter === group.key}
                    onClick={() => setFilter(group.key)}
                  >
                    {group.label} · {group.count}
                  </button>
                ))}
            </div>

            <ul className="import__list">
              {visible.map((row) => {
                const open = editing === row.id
                return (
                  <li key={row.id} className={`import__row import__row--${row.status}`}>
                    <div className="import__rowHead">
                      <span className="import__brand">{row.brand || (language === 'hi' ? 'बिना नाम' : 'No merchant')}</span>
                      <span className="import__amount">{money(toPaise(row.balance ?? row.value))}</span>
                      <span className="import__date">
                        {row.noExpiry ? c.noExpiry : row.expiry ? DAY(row.expiry) : c.notRecorded}
                      </span>
                      <span className={`import__tag import__tag--${row.status}`}>
                        {row.status === 'ready'
                          ? c.ready
                          : row.status === 'review'
                            ? c.review
                            : row.status === 'duplicate'
                              ? row.dupKind === 'batch'
                                ? c.dupBatch
                                : c.dupWallet
                              : row.status === 'conflict'
                                ? c.conflict
                                : c.skipped}
                      </span>
                    </div>
                    <div className="import__rowMeta">
                      <span className="import__code" aria-label={`${c.code} ${row.code ? maskCode(row.code) : '—'}`}>
                        {row.code ? (revealed[row.id] ? row.code : maskCode(row.code)) : '—'}
                      </span>
                      {row.code && (
                        <button
                          type="button"
                          className="import__mini"
                          onClick={() => setRevealed((map) => ({ ...map, [row.id]: !map[row.id] }))}
                        >
                          {revealed[row.id] ? c.hide : c.reveal}
                        </button>
                      )}
                      <span className="import__pin">
                        {row.pin ? `${c.pin} ••••` : `${c.pin} — ${c.notRecorded}`}
                      </span>
                      {row.source && <span className="import__source">{row.source}</span>}
                    </div>
                    {row.problems.length > 0 && (
                      <ul className="import__problems">
                        {row.problems.map((problem) => (
                          <li key={problem}>{problem}</li>
                        ))}
                      </ul>
                    )}
                    <div className="import__rowActions">
                      {row.status === 'review' && (
                        <button
                          type="button"
                          className="import__mini import__mini--go"
                          onClick={() => setStatus(row.id, 'ready')}
                        >
                          {c.looksRight}
                        </button>
                      )}
                      <button type="button" className="import__mini" onClick={() => setEditing(open ? null : row.id)}>
                        {open ? c.close : c.fix}
                      </button>
                      {row.status === 'skipped' ? (
                        <button type="button" className="import__mini" onClick={() => setStatus(row.id, 'ready')}>
                          {c.restore}
                        </button>
                      ) : (
                        row.status !== 'duplicate' && (
                          <button type="button" className="import__mini" onClick={() => setStatus(row.id, 'skipped')}>
                            {c.skip}
                          </button>
                        )
                      )}
                    </div>
                    {open && (
                      <div className="import__edit">
                        <label>
                          <span>{c.brand}</span>
                          <input value={row.brand} onChange={(event) => update(row.id, { brand: event.target.value })} />
                        </label>
                        <label>
                          <span>{c.code}</span>
                          <input
                            value={row.code}
                            inputMode="text"
                            autoCapitalize="characters"
                            onChange={(event) => update(row.id, { code: event.target.value })}
                          />
                        </label>
                        <label>
                          <span>{c.pin}</span>
                          <input value={row.pin} onChange={(event) => update(row.id, { pin: event.target.value })} />
                        </label>
                        <label>
                          <span>{c.balance}</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.amountText ?? (row.balance || row.value ? String(row.balance ?? row.value) : '')}
                            onChange={(event) => {
                              const text = event.target.value
                              const paise = parseAmount(text)
                              const amount = paise === null ? 0 : paise / 100
                              update(row.id, {
                                amountText: text,
                                balance: amount,
                                value: amount,
                                amountMissing: paise === null,
                              })
                            }}
                          />
                        </label>
                        <label>
                          <span>{c.expiry}</span>
                          <input
                            type="date"
                            value={row.expiry}
                            onChange={(event) => update(row.id, { expiry: event.target.value, noExpiry: false })}
                          />
                        </label>
                        <label>
                          <span>{c.source}</span>
                          <input value={row.source} onChange={(event) => update(row.id, { source: event.target.value })} />
                        </label>
                        <label>
                          <span>{language === 'hi' ? 'श्रेणी' : 'Category'}</span>
                          <select
                            value={row.category}
                            onChange={(event) => update(row.id, { category: event.target.value as Draft['category'] })}
                          >
                            {CATEGORIES.map((entry) => (
                              <option key={entry} value={entry}>
                                {entry}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>

            <div className="import__actions import__actions--sticky">
              <button type="button" className="btn btn--ghost" onClick={() => setStep('paste')}>
                {c.back}
              </button>
              <button
                type="button"
                className="btn btn--solid"
                onClick={saveAll}
                disabled={counts.ready === 0 || step === 'saved'}
              >
                {counts.ready > 0 ? c.saveReady(counts.ready) : c.saveNone}
              </button>
              <button type="button" className="btn btn--ghost" onClick={onClose}>
                {c.done}
              </button>
            </div>
          </div>
        )}

        {step === 'history' && (
          <div className="import__history">
            <button type="button" className="import__link" onClick={() => setStep('choose')}>
              ← {c.back}
            </button>
            {history.length === 0 && <p className="import__muted">{c.empty}</p>}
            <ul className="import__list">
              {history.map((record) => (
                <li key={record.id} className="import__row">
                  <div className="import__rowHead">
                    <span className="import__brand">{new Date(record.at).toLocaleString('en-GB')}</span>
                    <span className="import__amount">
                      {record.saved} {c.ready.toLowerCase()}
                    </span>
                  </div>
                  <p className="import__muted">
                    {c.savedLine(record.saved, record.skipped, record.review)}
                    {record.undoneAt ? ` · ${c.undoDone(record.undone)}` : ''}
                  </p>
                  {!record.undoneAt && record.saved > 0 && (
                    <div className="import__rowActions">
                      <button
                        type="button"
                        className="import__mini"
                        onClick={() => {
                          onUndo(record)
                          setHistory(readHistory())
                        }}
                      >
                        {c.undo}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
