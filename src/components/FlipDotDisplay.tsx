import type { CSSProperties } from 'react'
import { FLIP_ROWS, isDotLit, layoutFlip } from '../lib/flipFont'

export type FlipDotTone = 'brand' | 'scan' | 'done' | 'review' | 'error'

type Props = {
  text: string
  tone?: FlipDotTone
  /** Accessible sentence; the dots themselves are decoration. */
  label?: string
  size?: 'lg' | 'sm'
  className?: string
}

/**
 * A mechanical flip-dot board: seven rows of dots in as many columns as the
 * word needs, each column flipping in a little after the one before it. The
 * surface is recessed, the dots sit in holes and the lit face catches a warm
 * light — no filters, no canvas, just transform and background swaps so it
 * stays cheap on a phone.
 *
 * The board is rebuilt (`key={text}`) whenever the word changes, which is what
 * replays the flip. It never carries a code or a PIN: only words the app says
 * out loud.
 */
export function FlipDotDisplay({ text, tone = 'brand', label, size = 'sm', className }: Props) {
  const columns = layoutFlip(text)
  const rows = Array.from({ length: FLIP_ROWS }, (_, row) => row)

  return (
    <div
      className={`flipdot flipdot--${tone} flipdot--${size}${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={label ?? text}
      data-text={text}
    >
      <span className="flipdot__led" aria-hidden="true" />
      <div
        className="flipdot__board"
        key={text}
        style={{ '--cols': columns.length } as CSSProperties}
        aria-hidden="true"
      >
        {columns.map((bits, col) => (
          <span className="flipdot__col" key={col} style={{ '--c': col } as CSSProperties}>
            {rows.map((row) => (
              <span
                key={row}
                className={`flipdot__dot${isDotLit(bits, row) ? ' is-on' : ''}`}
                style={{ '--r': row, '--c': col } as CSSProperties}
              />
            ))}
          </span>
        ))}
      </div>
      <span className="flipdot__glare" aria-hidden="true" />
    </div>
  )
}
