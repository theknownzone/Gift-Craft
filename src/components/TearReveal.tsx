import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { feedback, zipFinish, zipHold, zipMove, zipStart, zipStop } from '../lib/feedback'
import { groupCode } from '../lib/cards'
import { claimReveal, registerReveal } from '../lib/revealGuard'
import type { Translate } from '../lib/i18n'

type Props = {
  code: string
  pin?: string
  compact?: boolean
  brand?: string
  t?: Translate
  onCopy?: () => void
  onCopyPin?: () => void
  /** Replaces the built-in code/PIN block once open; receives the hide action. */
  details?: (hide: () => void) => ReactNode
}

const OPEN_AT = 0.80
const OPEN_MS = 310
const CLOSE_MS = 300
/** A press that travels less than this is a tap, not a drag. */
const TAP_SLOP = 8
/** How long a still thumb keeps the rasp silent before the next movement. */
const HOLD_QUIET_MS = 120

function reduceMotion(): boolean {
  if (typeof window === 'undefined') return true
  if (document.documentElement.dataset.motion === 'reduced') return true
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * "Unzip to reveal": the code sits behind a zip that follows the thumb. One tap
 * opens it, a pull slides the runner along with the finger, and a short drag
 * springs shut again. The keyboard and screen-reader path is the same button,
 * labelled "Reveal code", so no gesture is required. The rasp follows movement
 * only: still finger, quiet strip.
 */
export function TearReveal({ code, pin, compact = false, brand, t, onCopy, onCopyPin, details }: Props) {
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [animating, setAnimating] = useState<'opening' | 'closing' | null>(null)
  const [burst, setBurst] = useState(0)
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const boxRef = useRef<HTMLDivElement | null>(null)
  const drag = useRef({ x: 0, y: 0, at: 0, from: 0, lastX: 0, lastAt: 0, moved: 0, live: false })
  const progressRef = useRef(0)
  const runRef = useRef<number | null>(null)
  const busyRef = useRef(false)
  const quietTimer = useRef<number | null>(null)

  const setZip = useCallback((value: number) => {
    progressRef.current = value
    setProgress(value)
  }, [])

  const stopRun = useCallback(() => {
    if (runRef.current !== null) cancelAnimationFrame(runRef.current)
    runRef.current = null
  }, [])

  /**
   * Movement feeds the sound; no movement has to take it away again, because a
   * still thumb sends no pointermove at all.
   */
  const holdQuiet = useCallback(() => {
    if (quietTimer.current !== null) window.clearTimeout(quietTimer.current)
    quietTimer.current = window.setTimeout(() => {
      quietTimer.current = null
      zipHold()
    }, HOLD_QUIET_MS)
  }, [])

  const stopQuietTimer = useCallback(() => {
    if (quietTimer.current !== null) window.clearTimeout(quietTimer.current)
    quietTimer.current = null
  }, [])

  /**
   * Drives the pull from where it is to `to` frame by frame, so the whole strip
   * is one movement rather than a jump: the rasp follows the travel and the
   * metal settles with a click at the end.
   */
  const runZip = useCallback(
    (to: number, ms: number, done?: () => void, soft = false) => {
      stopRun()
      const from = progressRef.current
      const width = boxRef.current?.clientWidth || 180
      const start = performance.now()
      let lastX = from * width
      zipStart()
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / ms))
        const eased = soft ? t * t * (3 - 2 * t) : 1 - Math.pow(1 - t, 3)
        const value = from + (to - from) * eased
        setZip(value)
        const x = value * width
        zipMove(x - lastX, 16)
        lastX = x
        if (t < 1) {
          runRef.current = requestAnimationFrame(step)
          return
        }
        runRef.current = null
        zipFinish()
        done?.()
      }
      runRef.current = requestAnimationFrame(step)
    },
    [setZip, stopRun],
  )

  /** Sparkles fire once per open, then unmount so the next open can replay. */
  const sparkle = useCallback(() => {
    if (reduceMotion()) return
    setBurst((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!burst) return
    const id = window.setTimeout(() => setBurst(0), 820)
    return () => window.clearTimeout(id)
  }, [burst])

  const reveal = useCallback(() => {
    if (open || busyRef.current) return
    claimReveal(uid)
    sparkle()
    const from = progressRef.current
    if (reduceMotion() || from >= 0.999) {
      setZip(1)
      setOpen(true)
      zipFinish()
      feedback('open')
      return
    }
    busyRef.current = true
    setAnimating('opening')
    // A drag that is already half way open finishes in less time than a cold tap.
    runZip(1, Math.max(105, Math.round(OPEN_MS * (1 - from))), () => {
      busyRef.current = false
      setAnimating(null)
      setOpen(true)
      feedback('open')
    })
  }, [open, runZip, setZip, sparkle])

  const hide = () => {
    if (busyRef.current) return
    feedback('tap')
    if (reduceMotion()) {
      setZip(0)
      setOpen(false)
      return
    }
    busyRef.current = true
    setAnimating('closing')
    // Put the closed track back on screen at the open mark, then run it shut.
    setZip(1)
    setOpen(false)
    runZip(0, CLOSE_MS, () => {
      busyRef.current = false
      setAnimating(null)
    }, true)
  }

  useEffect(() => {
    return () => {
      stopRun()
      stopQuietTimer()
      zipStop()
    }
  }, [stopQuietTimer, stopRun])

  /* Another ticket opening, a screen change or the app going to the background
     masks this one immediately, with no closing animation to wait for. */
  const openRef = useRef(open)
  openRef.current = open
  useEffect(
    () =>
      registerReveal(uid, () => {
        if (!openRef.current && progressRef.current === 0) return
        stopRun()
        busyRef.current = false
        setAnimating(null)
        setOpen(false)
        setZip(0)
        zipStop()
      }),
    [setZip, stopRun, uid],
  )

  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (busyRef.current) return
    const now = performance.now()
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      at: now,
      from: progressRef.current,
      lastX: event.clientX,
      lastAt: now,
      moved: 0,
      live: true,
    }
    setDragging(true)
    zipStart()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Older engines: no capture, the drag still tracks inside the strip.
    }
  }

  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const run = drag.current
    if (!run.live || busyRef.current) return
    const dx = event.clientX - run.x
    const dy = event.clientY - run.y
    if (Math.abs(dy) > Math.abs(dx) + 6 && Math.abs(dy) > 12) {
      run.live = false
      setDragging(false)
      stopQuietTimer()
      zipStop()
      setZip(run.from)
      return
    }
    const width = boxRef.current?.clientWidth ?? 150
    const travel = Math.max(60, width - 34)
    const next = Math.max(0, Math.min(1, run.from + dx / travel))
    const now = performance.now()
    zipMove(event.clientX - run.lastX, now - run.lastAt)
    holdQuiet()
    run.lastX = event.clientX
    run.lastAt = now
    run.moved = Math.max(run.moved, Math.abs(dx))
    setZip(next)
    if (next >= OPEN_AT) {
      run.live = false
      setDragging(false)
      stopQuietTimer()
      reveal()
    }
  }

  const letGo = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (drag.current.live && event.clientX !== drag.current.lastX) move(event)
    const run = drag.current
    if (!run.live) return
    run.live = false
    setDragging(false)
    stopQuietTimer()
    zipStop()
    if (run.moved < TAP_SLOP) {
      // One tap opens the strip, the same way the "Reveal code" button does.
      reveal()
      return
    }
    if (progressRef.current >= OPEN_AT) {
      reveal()
      return
    }
    // A short drag springs back shut, so a half pull never leaves a gap.
    setZip(0)
  }

  const cancel = () => {
    drag.current.live = false
    setDragging(false)
    stopQuietTimer()
    zipStop()
    setZip(0)
  }

  /**
   * A pointer tap is already handled when the pull is let go. This click path
   * covers keyboard and assistive activation, so the zip is never gesture-only.
   */
  const tapZip = () => {
    if (open || busyRef.current) return
    if (performance.now() - drag.current.at < 700) return
    reveal()
  }

  const name = brand ? `${brand} ` : ''
  /**
   * Two vouchers from one merchant share a brand, so the label carries the
   * masked tail to keep every reveal button unique on a screen. It still opens
   * with the visible words ("Reveal code"), so voice control hits it by name
   * (WCAG 2.5.3), and never shows the secret before the user asks for it.
   */
  const tail = code.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase()
  const revealAria = (t ? t(pin ? 'zip.revealPinAria' : 'zip.revealAria') : 'Reveal code {tail} — {name}')
    .replace('{tail}', tail)
    .replace('{name}', brand ?? '')
    .replace(/\s*—\s*$/, '')
  const cls = [
    'zip',
    open ? 'is-open' : '',
    compact ? 'zip--compact' : '',
    dragging ? 'is-dragging' : '',
    animating ? 'is-zipping' : '',
    animating ? `is-${animating}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={boxRef}
      className={cls}
      style={{ '--zip': progress } as CSSProperties}
      onClick={tapZip}
    >
      {open ? (
        <div className="zip__inside">
          {details ? (
            details(hide)
          ) : (
            <>
              <p className="zip__code">{groupCode(code)}</p>
              {pin && (
                <p className="zip__pin">
                  <span className="zip__pin-label">PIN</span>
                  <span className="zip__pin-value">{pin}</span>
                </p>
              )}
              <div className="zip__actions">
                {onCopy && (
                  <button type="button" className="zip__copy" onClick={onCopy}>
                    Copy code
                  </button>
                )}
                {onCopyPin && pin && (
                  <button type="button" className="zip__copy zip__copy--pin" onClick={onCopyPin}>
                    Copy PIN
                  </button>
                )}
                <button type="button" className="zip__hide" onClick={hide}>
                  Hide
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="zip__bar">
            <div className="zip__track">
              <span className="zip__stop zip__stop--head" aria-hidden="true" />
              <span className="zip__stop zip__stop--tail" aria-hidden="true" />
              <span className="zip__closed" aria-hidden="true">
                <span className="zip__row zip__row--top" />
                <span className="zip__row zip__row--bottom" />
              </span>
              <span className="zip__parted" aria-hidden="true">
                <span className="zip__seam" />
                <span className="zip__row zip__row--top" />
                <span className="zip__row zip__row--bottom" />
              </span>
              {burst > 0 && (
                <span className="zip__sparks" key={burst} aria-hidden="true">
                  <span className="zip__spark zip__spark--1" />
                  <span className="zip__spark zip__spark--2" />
                  <span className="zip__spark zip__spark--3" />
                  <span className="zip__spark zip__spark--4" />
                  <span className="zip__spark zip__spark--5" />
                  <span className="zip__spark zip__spark--6" />
                </span>
              )}
              <button
                type="button"
                className="zip__hit"
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={letGo}
                onPointerCancel={cancel}
                aria-label={(t
                  ? t(pin ? 'zip.unzipPinAria' : 'zip.unzipAria')
                  : 'Unzip the {name}secret {tail}: drag the pull across, or press Enter to reveal'
                )
                  .replace('{name}', name)
                  .replace('{tail}', tail)}
                aria-expanded={open}
              >
                <span className="zip__pull" aria-hidden="true">
                  <svg viewBox="0 0 30 42" width="30" height="42" focusable="false">
                    <path d="M6 3h18a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" fill="var(--zip-metal)" stroke="var(--ink)" strokeWidth="2.4" />
                    <path d="M6 5h18a1 1 0 0 1 1 1v4H5V6a1 1 0 0 1 1-1Z" fill="var(--zip-metal-hi)" opacity=".8" />
                    <path d="M11 8v13M19 8v13" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" opacity=".55" />
                    <path d="M10 23h10l-2.4 15h-5.2Z" fill="var(--zip-metal)" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
                    <circle cx="15" cy="30" r="2.6" fill="none" stroke="var(--ink)" strokeWidth="2" />
                  </svg>
                </span>
              </button>
              <span className="zip__chain" aria-hidden="true">
                <svg viewBox="0 0 28 46" width="22" height="36" focusable="false">
                  <defs>
                    <linearGradient id={`${uid}-kc`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#fff1b8" />
                      <stop offset="0.45" stopColor="#f2c14a" />
                      <stop offset="1" stopColor="#a86f12" />
                    </linearGradient>
                    <linearGradient id={`${uid}-charm`} x1="0" y1="0" x2="0.7" y2="1">
                      <stop offset="0" stopColor="#ff9ec8" />
                      <stop offset="0.55" stopColor="#ff3e84" />
                      <stop offset="1" stopColor="#8b4dff" />
                    </linearGradient>
                  </defs>
                  <circle cx="14" cy="6" r="4.6" fill="none" stroke={`url(#${uid}-kc)`} strokeWidth="2.8" />
                  <circle cx="14" cy="6" r="4.6" fill="none" stroke="var(--ink)" strokeWidth=".9" opacity=".55" />
                  <circle cx="14" cy="15" r="3.4" fill="none" stroke={`url(#${uid}-kc)`} strokeWidth="2.4" />
                  <path d="M14 18.4v6" stroke={`url(#${uid}-kc)`} strokeWidth="2.2" strokeLinecap="round" />
                  <path
                    d="M14 42.5c-.4 0-8.4-5.6-8.4-11.4 0-3 2.1-5 4.7-5 1.7 0 3 .8 3.7 2.1.7-1.3 2-2.1 3.7-2.1 2.6 0 4.7 2 4.7 5 0 5.8-8 11.4-8.4 11.4Z"
                    fill={`url(#${uid}-charm)`}
                    stroke="var(--ink)"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <ellipse cx="11" cy="29.6" rx="2.2" ry="1.4" fill="#fff" opacity=".72" transform="rotate(-24 11 29.6)" />
                </svg>
              </span>
            </div>
          </div>
          <div className="zip__guide">
            {<p className="zip__hint">{t ? t('zip.slide') : 'Slide to reveal'}</p>}
            <button
              type="button"
              className="zip__reveal"
              onClick={(event) => {
                event.stopPropagation()
                reveal()
              }}
              aria-label={revealAria}
            >
              {compact ? t?.('zip.revealShort') ?? 'Reveal' : t?.('zip.reveal') ?? 'Reveal code'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
