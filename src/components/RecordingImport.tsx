import { useEffect, useRef, useState } from 'react'
import type { Language } from '../types'
import {
  type Candidate,
  type RecordingOutcome,
  type RecordingProgress,
  RecordingError,
  candidatesToText,
  readRecording,
  uncertaintyNotes,
} from '../lib/recordingImport'
import { feedback } from '../lib/feedback'

type Props = {
  language: Language
  /** Hands the read vouchers to the same review screen a pasted list uses. */
  onReady: (text: string, notes: string[][]) => void
  onPickPaste: () => void
  onPickScan: () => void
}

const clocks = (seconds: number) => `${seconds.toFixed(1)}s`

/**
 * Screen-recording import: one scroll of the Magicpin list becomes voucher
 * candidates on this device. Frames are read one at a time and the video is
 * released when the run ends, is cancelled or fails; every doubtful field is
 * named before anything is saved, and a decode failure always leaves paste and
 * screenshots one tap away.
 */
export function RecordingImport({ language, onReady, onPickPaste, onPickScan }: Props) {
  const hi = language === 'hi'
  const input = useRef<HTMLInputElement | null>(null)
  const abort = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<RecordingProgress | null>(null)
  const [outcome, setOutcome] = useState<RecordingOutcome | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string>('')

  useEffect(() => {
    return () => {
      abort.current?.abort()
    }
  }, [])

  const start = async (file: File) => {
    setError('')
    setOutcome(null)
    setProgress(null)
    setBusy(true)
    setName(file.name)
    const controller = new AbortController()
    abort.current = controller
    feedback('tap')
    try {
      const result = await readRecording(file, {
        signal: controller.signal,
        onProgress: (next) => setProgress(next),
      })
      setOutcome(result)
      setProgress(null)
      feedback('success')
    } catch (failure) {
      setProgress(null)
      if (failure instanceof RecordingError && failure.reason === 'cancelled') {
        setError(hi ? 'आयात रद्द हुआ।' : 'Import cancelled — nothing was read.')
      } else if (failure instanceof RecordingError) {
        setError(
          failure.reason === 'empty'
            ? hi
              ? 'उस रिकॉर्डिंग में कोई वाउचर कोड नहीं मिला।'
              : 'No voucher codes were readable in that recording.'
            : hi
              ? 'यह ब्राउज़र वह वीडियो नहीं खोल सका। स्क्रीनशॉट या पेस्ट किया हुआ लिस्ट इस्तेमाल करें।'
              : 'This browser could not open that video. Use screenshots or a pasted list instead.',
        )
      } else {
        setError(hi ? 'वीडियो पढ़ा नहीं जा सका।' : 'That recording could not be read.')
      }
    } finally {
      abort.current = null
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  const cancel = () => {
    abort.current?.abort()
    setBusy(false)
  }

  const use = () => {
    if (!outcome || outcome.candidates.length === 0) return
    onReady(candidatesToText(outcome.candidates), outcome.candidates.map(uncertaintyNotes))
  }

  const doubting = (candidate: Candidate) => uncertaintyNotes(candidate)

  return (
    <div className="rec">
      <label className="rec__drop" htmlFor="rec-file">
        <span className="rec__dropArt" aria-hidden="true">
          <svg viewBox="0 0 56 44" width="56" height="44" focusable="false">
            <rect x="2" y="7" width="52" height="34" rx="7" fill="var(--paper-2)" stroke="var(--ink)" strokeWidth="2.4" />
            <path d="M23 3h10a3 3 0 0 1 3 3v2H20V6a3 3 0 0 1 3-3Z" fill="var(--yellow)" stroke="var(--ink)" strokeWidth="2.4" />
            <path d="M22 18v12l10-6Z" fill="var(--pink)" stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M6 34h44" stroke="var(--ink)" strokeWidth="2" strokeDasharray="4 4" opacity=".5" />
          </svg>
        </span>
        <span className="rec__dropText">
          <strong>{hi ? 'स्क्रीन रिकॉर्डिंग चुनें' : 'Choose a screen recording'}</strong>
          <span>
            {hi
              ? 'लोकल वीडियो, सिर्फ़ इस फ़ोन पर पढ़ा जाता है'
              : 'A local video, read on this phone — nothing is uploaded'}
          </span>
        </span>
      </label>
      <input
        id="rec-file"
        ref={input}
        className="sr-only"
        type="file"
        accept="video/*"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void start(file)
        }}
      />

      {busy && (
        <div className="rec__run" role="status" aria-live="polite">
          <p className="rec__stat">
            {progress && progress.total > 0
              ? `${hi ? 'फ़्रेम' : 'Frame'} ${progress.frame} ${hi ? 'में से' : 'of'} ${progress.total} · ${clocks(progress.time)} / ${clocks(progress.duration)} · ${progress.found} ${hi ? 'मिले' : 'found'} · ${progress.skipped} ${hi ? 'छोड़े' : 'skipped'}`
              : hi
                ? 'वीडियो खोला जा रहा है…'
                : 'Opening the video…'}
          </p>
          <div className="rec__bar" aria-hidden="true">
            <span
              style={{
                width: `${progress && progress.total > 0 ? Math.round((progress.frame / progress.total) * 100) : 4}%`,
              }}
            />
          </div>
          <button type="button" className="btn btn--ghost" onClick={cancel}>
            {hi ? 'रद्द करें' : 'Cancel'}
          </button>
        </div>
      )}

      {error && (
        <div className="rec__error" role="alert">
          <p>{error}</p>
          <div className="rec__errorActs">
            <button type="button" className="btn btn--primary" onClick={onPickPaste}>
              {hi ? 'लिस्ट पेस्ट करें' : 'Paste the list instead'}
            </button>
            <button type="button" className="btn" onClick={onPickScan}>
              {hi ? 'स्क्रीनशॉट लें' : 'Use screenshots'}
            </button>
          </div>
        </div>
      )}

      {outcome && (
        <div className="rec__found">
          <p className="rec__head">
            {outcome.candidates.length}{' '}
            {outcome.candidates.length === 1
              ? hi
                ? 'वाउचर मिला'
                : 'voucher found'
              : hi
                ? 'वाउचर मिले'
                : 'vouchers found'}{' '}
            <span className="rec__sub">
              {name ? `${name} · ` : ''}
              {outcome.frames} {hi ? 'फ़्रेम' : 'frames'}, {outcome.repeats} {hi ? 'दोहराए' : 'repeats'},{' '}
              {outcome.blurry} {hi ? 'धुंधले' : 'blurry'}
            </span>
          </p>
          <ul className="rec__list">
            {outcome.candidates.map((candidate) => {
              const notes = doubting(candidate)
              return (
                <li key={candidate.code} className="rec__item">
                  {candidate.shot && (
                    <img
                      className="rec__shot"
                      src={candidate.shot}
                      alt={`Frame read at ${clocks(candidate.bestTime)}`}
                      width={96}
                      height={128}
                      loading="lazy"
                    />
                  )}
                  <div className="rec__body">
                    <p className="rec__brand">{candidate.brand ?? (hi ? 'अज्ञात मर्चेंट' : 'Merchant not read')}</p>
                    <p className="rec__code">{candidate.code}</p>
                    <p className="rec__fields">
                      {candidate.pin && <span>PIN {candidate.pin}</span>}
                      {candidate.balance && <span>₹{candidate.balance}</span>}
                      {candidate.expiry && <span>{candidate.expiry}</span>}
                    </p>
                    <p className="rec__seen">
                      {hi ? 'दिखा' : 'Seen'} {candidate.frames.map(clocks).slice(0, 4).join(', ')}
                    </p>
                    {notes.length > 0 && (
                      <ul className="rec__notes">
                        {notes.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          <div className="rec__acts">
            <button type="button" className="btn btn--primary" onClick={use}>
              {hi ? 'इन्हें जाँचें' : 'Review these'} · {outcome.candidates.length}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => input.current?.click()}>
              {hi ? 'दूसरी रिकॉर्डिंग' : 'Another recording'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
