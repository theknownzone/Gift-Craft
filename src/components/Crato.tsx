import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import {
  CRATO_H,
  CRATO_W,
  cratoFrame,
  cratoLabel,
  cratoTone,
} from '../lib/crato.ts'
import type { CratoExpression, CratoTone } from '../lib/crato.ts'
import { feedback } from '../lib/feedback.ts'
import { mascot } from '../lib/mascotState.ts'

/**
 * Crato on screen: a 48 x 24 LED matrix drawn on one canvas inside a bevelled
 * housing. Unlit dots are baked once into a background canvas, lit dots are a
 * pre-tinted glow sprite stamped with `lighter`, so a frame costs one composite
 * instead of 1,152 gradients. The loop pauses off screen, in a hidden tab and
 * entirely under reduced motion.
 */

const TONE: Record<CratoTone, string> = {
  brand: '#ffb15c',
  scan: '#7fe6ff',
  good: '#b7f06e',
  warn: '#ffd166',
  bad: '#ff7a6a',
  celebrate: '#ffe08a',
}

export type CratoSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg'

type CratoProps = {
  /** Fixes the face. Leave out to follow the app's live controller. */
  expression?: CratoExpression
  live?: boolean
  size?: CratoSize
  count?: number
  label?: string
  /** Eyes towards the action: -1 left, 1 right, and up/down for `gazeY`. */
  gaze?: number
  gazeY?: number
  /** Decoration only: no button, no accessible name, no tap. */
  decorative?: boolean
  chrome?: 'shell' | 'bare'
  className?: string
  style?: CSSProperties
}

function rgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const spriteCache = new Map<string, HTMLCanvasElement>()

function glowSprite(color: string, size: number): HTMLCanvasElement {
  const key = `${color}:${size}`
  const cached = spriteCache.get(key)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const centre = size / 2
    const gradient = ctx.createRadialGradient(centre, centre, 0, centre, centre, centre)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.24, color)
    gradient.addColorStop(0.58, rgba(color, 0.62))
    gradient.addColorStop(1, rgba(color, 0))
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
  }
  spriteCache.set(key, canvas)
  return canvas
}

function blinkAt(expression: CratoExpression, time: number): number {
  if (expression === 'sleeping' || expression === 'celebrate' || expression === 'failed') return 0
  const period = expression === 'scanning' ? 3800 : 4400
  const phase = time % period
  // Two quick lids on the first cycle, then one every period.
  if (phase > period - 170) return 1
  if (phase > 420 && phase < 560) return 1
  return 0
}

function gazeAt(expression: CratoExpression, time: number): number {
  if (expression === 'idle') return Math.sin(time / 2400) * 0.3
  if (expression === 'saved' || expression === 'celebrate') return 0
  return 0
}

export function Crato({
  expression,
  live = true,
  size = 'md',
  count,
  label,
  gaze,
  gazeY,
  decorative = false,
  chrome = 'shell',
  className,
  style,
}: CratoProps) {
  const snapshot = useSyncExternalStore(
    mascot.subscribe,
    mascot.getSnapshot,
    mascot.getSnapshot,
  )
  const [wink, setWink] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const night = new Date().getHours() < 6 || new Date().getHours() >= 23
  const face = wink ? 'wink' : (expression ?? (live ? night && snapshot.expression==='idle'?'sleeping':snapshot.expression : 'idle'))
  const badge = wink ? undefined : (count ?? (expression ? undefined : snapshot.count))
  const tone = cratoTone(face)
  const colour = TONE[tone]

  useEffect(() => {
    if (!wink) return
    const timer = window.setTimeout(() => setWink(false), 900)
    return () => window.clearTimeout(timer)
  }, [wink])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduce = document.documentElement.dataset.motion==='reduced' ||
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let baked = document.createElement('canvas')
    let width = 0

    const bake = () => {
      const box = wrap.getBoundingClientRect()
      const nextWidth = Math.max(96, Math.round(box.width * dpr))
      if (nextWidth === width) return
      width = nextWidth
      canvas.width = width
      canvas.height = Math.round((width * CRATO_H) / CRATO_W)
      const cell = canvas.width / CRATO_W
      const dot = Math.max(1.4, Math.min(cell * 0.3, cell))
      baked = document.createElement('canvas')
      baked.width = canvas.width
      baked.height = canvas.height
      const bg = baked.getContext('2d')
      if (bg) {
        bg.fillStyle = 'rgba(255, 255, 255, 0.055)'
        for (let y = 0; y < CRATO_H; y += 1) {
          for (let x = 0; x < CRATO_W; x += 1) {
            bg.beginPath()
            bg.arc((x + 0.5) * cell, (y + 0.5) * cell, dot, 0, Math.PI * 2)
            bg.fill()
          }
        }
      }
    }

    const paint = (time: number) => {
      const ctx = context
      const cell = canvas.width / CRATO_W
      const dot = Math.max(1.4, cell * 0.3)
      const sprite = glowSprite(colour, Math.max(8, Math.round(dot * 6)))
      const frame = cratoFrame(face, {
        time,
        blink: blinkAt(face, time),
        gaze: gaze ?? gazeAt(face, time),
        gazeY,
        count: badge,
      })
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(baked, 0, 0)
      ctx.globalCompositeOperation = 'lighter'
      const span = dot * 2.9
      for (let y = 0; y < CRATO_H; y += 1) {
        for (let x = 0; x < CRATO_W; x += 1) {
          const value = frame[y * CRATO_W + x]
          if (!value) continue
          ctx.globalAlpha = 0.45 + (value / 255) * 0.55
          ctx.drawImage(
            sprite,
            (x + 0.5) * cell - span / 2,
            (y + 0.5) * cell - span / 2,
            span,
            span,
          )
        }
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }

    bake()
    paint(900)
    const resize=new ResizeObserver(()=>{bake();paint(900)})
    resize.observe(wrap)
    if (reduce) return ()=>resize.disconnect()

    let visible = true
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting)
          })
        : null
    observer?.observe(wrap)

    let frameId = 0
    let last = 0
    const started = performance.now()
    const loop = (now: number) => {
      frameId = requestAnimationFrame(loop)
      if (!visible || document.hidden) return
      if (now - last < 1000 / 24) return
      last = now
      paint(now - started + 900)
    }
    frameId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frameId)
      observer?.disconnect()
      resize.disconnect()
    }
  }, [face, badge, colour, gaze, gazeY])

  const greet = () => {
    setWink(true)
    feedback('snap')
  }

  const panel = (
    <span className="crato__panel">
      <canvas ref={canvasRef} className="crato__canvas" aria-hidden="true" />
      <span className="crato__glare" aria-hidden="true" />
      <span className="crato__edge" aria-hidden="true" />
    </span>
  )

  return (
    <div
      ref={wrapRef}
      className={`crato crato--${size} crato--${chrome}${className ? ` ${className}` : ''}`}
      data-tone={tone}
      data-expression={face}
      style={style}
    >
      {decorative ? (
        panel
      ) : (
        <>
          <button
            type="button"
            className="crato__button"
            onClick={greet}
            aria-label={`${label ? `${label}. ` : ''}${cratoLabel(face)}. Tap for a wink.`}
          >
            {panel}
          </button>
          {/* A polite announcement: a face change is state, and state needs words. */}
          <span className="sr-only" role="status" aria-live="polite">
            {cratoLabel(face)}
          </span>
        </>
      )}
    </div>
  )
}

/**
 * The mango crate the face is mounted in: four hinged flaps, an inset dark LED
 * panel, brass screws, an engraved plate and a contact shadow. `open` lifts the
 * lids and lights the inside; the same node is reused for the intro's logo
 * morph so the transition is one continuous object, not a cut.
 */
export function Crate({
  face,
  open = false,
  plate = 'CARD CRATE',
  size = 'md',
  sweep = false,
  className,
  ledClass,
  slot,
}: {
  face?: ReactNode
  open?: boolean
  plate?: string | null
  size?: CratoSize
  sweep?: boolean
  className?: string
  ledClass?: string
  /** Things that land inside: painted over the cavity, behind the front wall. */
  slot?: ReactNode
}) {
  return (
    <div className={`krate krate--${size}${open ? ' is-open' : ''}${sweep ? ' is-swept' : ''}${className ? ` ${className}` : ''}`}>
      <span className="krate__shadow" aria-hidden="true" />
      <span className="krate__box">
        <span className="krate__inside" aria-hidden="true">
          <span className="krate__lamp" />
        </span>
        <span className="krate__flap krate__flap--back" aria-hidden="true" />
        <span className="krate__flap krate__flap--left" aria-hidden="true" />
        <span className="krate__flap krate__flap--right" aria-hidden="true" />
        <span className="krate__rim" aria-hidden="true" />
        <span className="krate__slot" aria-hidden="true">
          {slot}
        </span>
        <span className="krate__front">
          <span className="krate__stripe" aria-hidden="true" />
          <span className={`krate__led${ledClass ? ` ${ledClass}` : ''}`}>
            <span className="krate__led-bezel" aria-hidden="true" />
            {face}
          </span>
          <span className="krate__screw krate__screw--tl" aria-hidden="true" />
          <span className="krate__screw krate__screw--tr" aria-hidden="true" />
          <span className="krate__screw krate__screw--bl" aria-hidden="true" />
          <span className="krate__screw krate__screw--br" aria-hidden="true" />
          {plate ? <span className="krate__plate" aria-hidden="true">{plate}</span> : null}
          <span className="krate__sheen" aria-hidden="true" />
        </span>
        <span className="krate__flap krate__flap--front" aria-hidden="true" />
        <span className="krate__sweep" aria-hidden="true" />
      </span>
    </div>
  )
}
