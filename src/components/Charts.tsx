import { useEffect, useRef, useState } from 'react'
import { categoryColor, money, numberText } from '../lib/cards.ts'
import type { CategorySlice, MonthPoint } from '../lib/insights.ts'

/** Keep the first frame accurate and animate only actual changes. */
export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(target)
  const from = useRef(target)
  const frame = useRef(0)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (from.current === target || reduce || document.documentElement.dataset.motion === 'reduced') {
      from.current = target
      setValue(target)
      return
    }
    const start = performance.now()
    const origin = from.current
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      from.current = origin + (target - origin) * eased
      setValue(from.current)
      if (t < 1) frame.current = requestAnimationFrame(tick)
      else from.current = target
    }
    frame.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame.current)
  }, [target, duration])

  return value
}

export function CountUp({ value, prefix = '' }: { value: number; prefix?: string }) {
  const shown = useCountUp(value)
  return (
    <span className="num">
      {prefix}
      {numberText(shown)}
    </span>
  )
}

type BarsProps = { points: MonthPoint[]; height?: number; legend?: [string, string] }

/** Received against used, six months, drawn as paired bars with a baseline. */
export function MonthlyBars({ points, height = 168, legend = ['received', 'used'] }: BarsProps) {
  const max = Math.max(1, ...points.flatMap((point) => [point.received, point.used]))
  return (
    <div className="bars" style={{ height }}>
      <div className="bars__plot">
        {points.map((point, index) => (
          <div
            className="bars__group"
            key={point.key}
            title={`${point.label}: ${money(point.received)} ${legend[0]} · ${money(point.used)} ${legend[1]}`}
          >
            <div className="bars__pair">
              <span
                className="bars__bar bars__bar--in"
                style={{ height: `${Math.max(point.received > 0 ? 6 : 2, (point.received / max) * 100)}%`, animationDelay: `${index * 60}ms` }}
              />
              <span
                className="bars__bar bars__bar--out"
                style={{ height: `${Math.max(point.used > 0 ? 6 : 2, (point.used / max) * 100)}%`, animationDelay: `${index * 60 + 40}ms` }}
              />
            </div>
            <span className="bars__label">{point.label}</span>
          </div>
        ))}
      </div>
      <div className="bars__legend">
        <span><i className="dots dots--in" /> {legend[0]}</span>
        <span><i className="dots dots--out" /> {legend[1]}</span>
      </div>
    </div>
  )
}

type DonutProps = { slices: CategorySlice[]; size?: number; ariaLabel?: string; centreLabel?: string }

export function CategoryDonut({ slices, size = 190, ariaLabel = 'Live balance by category', centreLabel = 'live balance' }: DonutProps) {
  const radius = size / 2 - 16
  const circumference = 2 * Math.PI * radius
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  let offset = 0

  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={ariaLabel}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--line)" strokeWidth="20" />
        {total > 0 &&
          slices.map((slice, index) => {
            const length = slice.share * circumference
            const dash = `${Math.max(0, length - 3)} ${circumference}`
            const element = (
              <circle
                key={slice.category}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={categoryColor(slice.category)}
                strokeWidth="20"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                style={{ animationDelay: `${index * 90}ms` }}
                className="donut__slice"
              />
            )
            offset += length
            return element
          })}
      </svg>
      <div className="donut__centre">
        <span className="donut__value">{money(total)}</span>
        <span className="donut__label">{centreLabel}</span>
      </div>
    </div>
  )
}

export function Ring({ value, size = 132, label }: { value: number; size?: number; label?: string }) {
  const shown = useCountUp(value, 1100)
  const radius = size / 2 - 10
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, shown))
  const tone = value >= 75 ? 'good' : value >= 45 ? 'warn' : 'bad'
  return (
    <div className={`ring ring--${tone}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--line)" strokeWidth="10" />
        <circle
          className="ring__arc"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * circumference} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring__centre">
        <span className="ring__value">{Math.round(shown)}</span>
        <span className="ring__label">{label ?? 'health'}</span>
      </div>
    </div>
  )
}
