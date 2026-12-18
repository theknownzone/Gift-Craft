import { CopyIcon } from "./Icons"
import { Jacket } from './Jacket'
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
 * "Unzip to reveal": the code sits behind a zip that follows the thumb. A long enough pull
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
  const drag = useRef({ travel: 116, x: 0, y: 0, at: 0, from: 0, lastX: 0, lastAt: 0, moved: 0, live: false })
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
      let lastTime = start
      zipStart()
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / ms))
        const eased = soft ? t * t * (3 - 2 * t) : 1 - Math.pow(1 - t, 3)
        const value = from + (to - from) * eased
        setZip(value)
        const x = value * width
        zipMove(x - lastX, now - lastTime)
        lastTime = now
        lastX = x
        if (t < 1) {
          runRef.current = requestAnimationFrame(step)
          return
        }
        runRef.current = null
        zipStop()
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
        if (!openRef.current && !busyRef.current && !drag.current.live && progressRef.current === 0) return
        drag.current.live = false
        setDragging(false)
        stopQuietTimer()
        setBurst(0)
        stopRun()
        busyRef.current = false
        setAnimating(null)
        setOpen(false)
        setZip(0)
        zipStop()
      }),
    [setZip, stopQuietTimer, stopRun, uid],
  )

  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (!event.isPrimary || busyRef.current) return
    const now = performance.now()
    drag.current = {
      travel: Math.max(60, (boxRef.current?.clientWidth ?? 150) - 34),
      x: event.clientX,
      y: event.clientY,
      at: now,
      from: progressRef.current,
      lastX: event.clientX,
      lastAt: now,
      moved: 0,
      live: true,
    }
    // Wait for horizontal intent. A resting finger or a page scroll stays silent.
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Older engines: no capture, the drag still tracks inside the strip.
    }
  }

  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const run = drag.current
    if (!event.isPrimary || !run.live || busyRef.current) return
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
    if (!run.moved) {
      if (dx < 16 || dx < 1.45 * Math.abs(dy)) return
      setDragging(true)
      zipStart()
    }
    const travel = run.travel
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
    if (!event.isPrimary) return
    if (drag.current.live && event.clientX !== drag.current.lastX) move(event)
    const run = drag.current
    if (!run.live) return
    run.live = false
    setDragging(false)
    stopQuietTimer()
    zipStop()
    if (run.moved < TAP_SLOP) {
      setZip(0)
      return
    }
    if (progressRef.current >= OPEN_AT) {
      reveal()
      return
    }
    if (reduceMotion()) { setZip(0); return }
    busyRef.current = true
    setAnimating('closing')
    runZip(0,180,()=>{ busyRef.current=false; setAnimating(null) })
  }

  const cancel = () => {
    drag.current.live = false
    setDragging(false)
    stopQuietTimer()
    zipStop()
    setZip(0)
  }

  const name = brand ? brand + ' ' : ''
  const tail = code.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase()
  const cls = [
    'zip',
    pin ? 'zip--with-pin' : '',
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
      onClick={e=>e.stopPropagation()}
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
                    <CopyIcon size={14}/> Copy code
                  </button>
                )}
                {onCopyPin && pin && (
                  <button type="button" className="zip__copy zip__copy--pin" onClick={onCopyPin}>
                    <CopyIcon size={14}/> Copy PIN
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
              <Jacket p={progress} id={uid}/>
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
                onClick={e=>{ e.stopPropagation(); if(e.detail===0) reveal() }}
                onLostPointerCapture={()=>{if(drag.current.live)cancel()}}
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
                aria-expanded={open} />
            </div>
          </div>
          <div className="zip__guide">
            {<p className="zip__hint">{t ? t('zip.slide') : 'Slide to reveal'}</p>}
            <span aria-hidden="true" className="pull-distance">80% →</span>
          </div>
        </>
      )}
    </div>
  )
}
