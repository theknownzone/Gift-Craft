import { useId } from 'react'
import type { Category } from '../types'

/**
 * Category doodles: hand-drawn strokes that sit in the ink head of a card, the
 * way a shop window is drawn on with chalk. One set per category, scattered on
 * a fixed grid so a row of cards reads as a pattern, not clutter. They float
 * on hover and when the card is flipped; everything is CSS, no images.
 */

const SHAPES: Record<Category, string[]> = {
  Food: [
    'M3 9c0-3 4-5 9-5s9 2 9 5H3z M3 12h18 M4.5 15c1.6 2.2 3.2 2.2 4.8 0s3.2-2.2 4.8 0 3.2 2.2 4.8 0 M6 18h12',
    'M12 3l8 15-8 2-8-2z M9 10.5h.01 M12.5 13h.01 M10 15.5h.01',
    'M5 8h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z M16 10h2a2 2 0 0 1 0 4h-2 M8 4.5v2 M11 3v2.5',
    'M4 12h16c0 4.2-3.6 7.5-8 7.5S4 16.2 4 12z M7 12c0-3 2-5 5-5s5 2 5 5 M15 3l4 8',
  ],
  Shopping: [
    'M6 8h12l1 13H5z M9 8V6a3 3 0 0 1 6 0v2',
    'M4 12l8-8h6v6l-8 8z M15 7.5h.01',
    'M3 4h2l2.5 10h10L20 7H6 M9.5 18h.01 M17 18h.01',
    'M7 9h10l-1.2 11H8.2z M9 9V7a3 3 0 0 1 6 0v2 M10 13h4',
  ],
  Entertainment: [
    'M3 9V6h18v3a3 3 0 0 0 0 6v3H3v-3a3 3 0 0 0 0-6z M8 6v12',
    'M6 9h12l-1.4 11H7.4z M7.5 5.5h.01 M11 4h.01 M14.5 5.5h.01 M17 4h.01',
    'M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M9 11v3 M7.5 12.5h3 M15.5 12h.01 M17 14h.01',
    'M4 6h16v12H4z M8 6v12 M16 6v12 M4 10h4 M4 14h4 M16 10h4 M16 14h4',
  ],
  Gaming: [
    'M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z M9 11v3 M7.5 12.5h3 M15.5 12h.01 M17 14h.01',
    'M12 3l2.6 5.6 6 .7-4.4 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.3l6-.7z',
    'M6 8h12v8H6z M8 8V6h8v2 M9 12h.01 M12 12h.01 M15 12h.01',
  ],
  Apps: [
    'M7 3h10v18H7z M10.5 18.5h3',
    'M4 5h6v6H4z M14 5h6v6h-6z M4 13h6v6H4z M14 13h6v6h-6z',
    'M6 17a5 5 0 0 1 .6-9.9A6 6 0 0 1 18 8.5 4 4 0 0 1 18 17z M12 11v6 M9 14l3 3 3-3',
  ],
  Travel: [
    'M2 13l20-7-7 19-2.6-8.2z M12.4 16.8L9 13.4',
    'M5 9h14v11H5z M9 9V6.5h6V9 M5 13h14 M8 20v1.5 M16 20v1.5',
    'M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z M12 7.5h.01',
  ],
  Beauty: [
    'M9 21h6V12H9z M10 12V8l4-4v8 M10 16h4',
    'M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8z M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z',
    'M5 15c0-4 3-8 7-8s7 4 7 8-3 6-7 6-7-2-7-6z M9 13h.01 M15 13h.01 M9.5 16.5c1.5 1 3.5 1 5 0',
  ],
  Fashion: [
    'M12 4a2 2 0 1 1 2 2c-1.1 0-2 .9-2 2v1 M4 12l8-3 8 3 M4 12l2 8 M20 12l-2 8',
    'M7 9h10l-1.2 11H8.2z M9 9V7a3 3 0 0 1 6 0v2 M10 13h4',
    'M9 4h6l3 6-3 2v8H9v-8L6 10z M9 9h6',
    'M4 7l8-3 8 3-8 3z M6 9v7l6 3 6-3V9',
  ],
  Groceries: [
    'M4 10h16l-2 10H6z M7 10l1-3M17 10l-1-3 M9 14v3M13 14v3M17 14v3',
    'M5 12h14c0 5-3 8-7 8s-7-3-7-8z M8 12c0-3 1.6-5 4-5s4 2 4 5 M15 4l4 7',
    'M8 20V9h8v11 M10 9V6h4v3 M8 13h8 M8 17h8',
    'M6 8c0-2 2-4 6-4s6 2 6 4-2 3-6 3-6-1-6-3z M12 11v9 M8 20h8',
  ],
  Electronics: [
    'M5 6h14v10H5z M3 19h18 M9 19l1-3M15 19l-1-3',
    'M9 4h6v10H9z M10 7h4 M11 16h2 M12 16v4 M9 20h6',
    'M4 14V9a2 2 0 0 1 2-2h5 M15 7h3a2 2 0 0 1 2 2v5 M7 17h10 M7 17a3 3 0 1 1-3-3 M17 17a3 3 0 1 0 3-3',
    'M8 5h8v12H8z M10 9h4M10 13h4 M12 17v3 M8 20h8',
  ],
  Other: [
    'M4 10h16v11H4z M3 7h18v3H3z M12 7v14 M8.5 7C7 5 8 3 10 3s2.5 2.5 2 4 M15.5 7c1.5-2 .5-4-1.5-4s-2.5 2.5-2 4',
    'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.4 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z',
    'M12 4l2 4.5 4.5.5-3.4 3 1 4.5L12 14.2 7.9 16.5l1-4.5-3.4-3 4.5-.5z',
  ],
}

const LAYOUT: { x: number; y: number; r: number; s: number }[] = [
  { x: 8, y: 10, r: -12, s: 1.15 },
  { x: 176, y: 16, r: 14, s: 0.9 },
  { x: 132, y: 62, r: -8, s: 1 },
  { x: 28, y: 74, r: 10, s: 0.78 },
  { x: 96, y: 20, r: 20, s: 0.6 },
  { x: 62, y: 96, r: -16, s: 0.7 },
  { x: 158, y: 100, r: 8, s: 0.66 },
]

/** One card's worth of doodles, as a single SVG so it costs one paint layer. */
export function CardDoodles({ category }: { category: Category }) {
  const shapes = SHAPES[category] ?? SHAPES.Other
  return (
    <svg className="doodles" viewBox="0 0 200 120" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      {LAYOUT.map((spot, index) => (
        <g
          key={index}
          className="doodles__item"
          style={{ animationDelay: `${index * 320}ms` }}
          transform={`translate(${spot.x} ${spot.y}) rotate(${spot.r}) scale(${spot.s})`}
        >
          <path d={shapes[index % shapes.length]} />
        </g>
      ))}
    </svg>
  )
}

/** A bigger drawing for empty shelves and the screenshot gallery. */
export function DoodleScene({ category = 'Other', tone = 'pink' }: { category?: Category; tone?: 'pink' | 'yellow' | 'teal' }) {
  const shapes = SHAPES[category] ?? SHAPES.Other
  return (
    <svg className={`doodle-scene doodle-scene--${tone}`} viewBox="0 0 220 140" aria-hidden="true" focusable="false">
      <circle className="doodle-scene__blob" cx="62" cy="58" r="42" />
      <rect className="doodle-scene__block" x="120" y="26" width="64" height="64" rx="14" transform="rotate(8 152 58)" />
      {[0, 1, 2].map((index) => {
        const spot = [
          { x: 34, y: 48, r: -10, s: 1.9 },
          { x: 132, y: 62, r: 12, s: 1.5 },
          { x: 92, y: 100, r: -6, s: 1.1 },
        ][index]
        return (
          <g key={index} transform={`translate(${spot.x} ${spot.y}) rotate(${spot.r}) scale(${spot.s})`} className="doodle-scene__item">
            <path d={shapes[index % shapes.length]} />
          </g>
        )
      })}
    </svg>
  )
}

/**
 * Small margin doodles, in the same pen as the category set. They mark the three
 * places a paper wallet would be drawn on: the receipt by the home pouch, the
 * ticket stub at the empty shelf edge and the gift tag on a finished import.
 */
export function ReceiptDoodle({ className }: { className?: string }) {
  return (
    <svg
      className={`doodle doodle--receipt${className ? ` ${className}` : ''}`}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(-6 32 32)">
        <path
          d="M16 9h32v44l-5.3-3-5.3 3-5.4-3-5.3 3-5.3-3-5.4 3z"
          fill="#FFF6E6"
          stroke="#1A1512"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M22 16h21" stroke="#1A1512" strokeWidth="2.2" opacity="0.8" />
        <path d="M22 22h14" stroke="#1A1512" strokeWidth="2.2" opacity="0.5" />
        <path d="M22 27h19" stroke="#1A1512" strokeWidth="2.2" opacity="0.35" strokeDasharray="2 3" />
        <circle cx="32" cy="40" r="7.4" fill="#2F9E63" stroke="#1A1512" strokeWidth="2.2" />
        <path
          d="M28.4 40.2l2.6 2.6 4.8-5.4"
          fill="none"
          stroke="#FFF6E6"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}

export function TicketStubDoodle({ className }: { className?: string }) {
  return (
    <svg className={`doodle doodle--ticket${className ? ` ${className}` : ''}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d="M6 22h52v8a4 4 0 0 0 0 8v8H6v-8a4 4 0 0 0 0-8z" />
      <path className="doodle__perf" d="M24 24v20" />
      <path d="M30 28h16M30 34h11" />
      <circle className="doodle__hole" cx="15" cy="32" r="3" />
    </svg>
  )
}

export function GiftTagDoodle({ className }: { className?: string }) {
  return (
    <svg className={`doodle doodle--tag${className ? ` ${className}` : ''}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path className="doodle__tag" d="M26 24 44 12l12 8-18 12z" />
      <path d="M26 24l-2 14 22 10 2-14M24 38c-4 2-6 6-4 9s7 3 9-1" />
      <circle className="doodle__hole" cx="42" cy="20" r="2.4" />
    </svg>
  )
}

/** A screenshot being read: phone, corner brackets and a zip strip across it. */
export function ScanFrameDoodle({ className }: { className?: string }) {
  return (
    <svg className={`doodle doodle--scan${className ? ` ${className}` : ''}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d="M21 6h22a7 7 0 0 1 7 7v38a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7V13a7 7 0 0 1 7-7z" />
      <path d="M27 12h10" />
      <path className="doodle__perf" d="M18 33h28" />
      <path d="M21 29v8M27 29v8M33 29v8M39 29v8M45 29v8" />
      <path d="M28 47l4 4 8-9" />
    </svg>
  )
}

/** The pouch's own pull tab with its teeth parting — the gesture, drawn. */
export function ZipPullDoodle({ className }: { className?: string }) {
  return (
    <svg className={`doodle doodle--zip${className ? ` ${className}` : ''}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d="M6 24h20M38 24h20" />
      <path className="doodle__perf" d="M6 24h20M38 24h20" />
      <path d="M12 19v10M20 19v10M44 19v10M52 19v10" />
      <path d="M27 17h10a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H27z" />
      <path d="M34 36l2 12-6 8-6-8 2-12" />
      <circle cx="30" cy="45" r="2.2" />
    </svg>
  )
}

/** A checked mark for a batch that has been looked over, stamp and all. */
export function StampDoodle({ className }: { className?: string }) {
  return (
    <svg className={`doodle doodle--stamp${className ? ` ${className}` : ''}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path className="doodle__perf" d="M12 14h40v34H12z" />
      <path d="M8 10h44v6H8zM8 50h44v4H8z" />
      <path d="M22 32l7 7 14-16" />
      <path d="M46 12l10-6M50 18l12-4" />
    </svg>
  )
}

type PouchState = 'open' | 'full' | 'empty'

/**
 * The home crate: an open cardboard box with two gift cards peeking out. Drawn
 * in the same ink-and-flat-colour style as the pouch so the two read as one set,
 * and shaped to sit in the balance card's top corner without touching a figure.
 */
/**
 * The crate character. A deep mango crate with a glossy front panel, a smiling
 * face, two vouchers and a receipt standing in it, and a lid flap thrown back —
 * drawn from the same light direction as the pouch so the two read as one set.
 * Sized to be the dashboard's artwork, not a decoration in its corner.
 */
export type CrateState = 'open' | 'cheer' | 'empty' | 'worried' | 'done' | 'rest'

/**
 * The crate mascot. One body, one lid, one pair of eyes — only the face and the
 * contents change: 'open' holds a fresh haul, 'empty' shows a dashed ghost where
 * cards used to be, 'worried' keeps the cards but droops for an expiry, 'cheer'
 * throws the lid back after an import and 'done' wears a spent stamp.
 */
export function CrateScene({ className, state = 'open' }: { className?: string; state?: CrateState }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg
      className={`crate crate--${state}${className ? ` ${className}` : ''}`}
      viewBox="0 0 220 196"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-crate`} x1="0.18" y1="0" x2="0.72" y2="1">
          <stop offset="0" stopColor="var(--crate-top)" />
          <stop offset="0.5" stopColor="var(--crate-mid)" />
          <stop offset="1" stopColor="var(--crate-low)" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="var(--crate-side-top)" />
          <stop offset="1" stopColor="var(--crate-side-low)" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="0.1" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="var(--crate-rim-top)" />
          <stop offset="1" stopColor="var(--crate-rim-low)" />
        </linearGradient>
        <linearGradient id={`${uid}-inner`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--crate-inner-top)" />
          <stop offset="1" stopColor="var(--crate-inner-low)" />
        </linearGradient>
        <linearGradient id={`${uid}-card-a`} x1="0.05" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="var(--crate-card-a-top)" />
          <stop offset="1" stopColor="var(--crate-card-a-low)" />
        </linearGradient>
        <linearGradient id={`${uid}-card-b`} x1="0.05" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="var(--crate-card-b-top)" />
          <stop offset="1" stopColor="var(--crate-card-b-low)" />
        </linearGradient>
        <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <ellipse className="crate__shadow" cx="114" cy="180" rx="78" ry="10" />

      {/* The lid, thrown back behind the box */}
      <g transform="rotate(-7 110 74)">
        <rect className="crate__lid" x="34" y="52" width="154" height="26" rx="9" style={{ fill: `url(#${uid}-rim)` }} />
        <path className="crate__lid-seam" d="M66 56v18M154 56v18" />
      </g>

      {/* Receipt standing up at the back, and two vouchers over the rim */}
      <g className="crate__cards">
        <g transform="rotate(8 146 58)">
          <path
            className="crate__receipt"
            d="M132 24h30v62l-6-5-6 5-6-5-6 5-6-5z"
          />
          <path className="crate__receipt-line" d="M137 36h20M137 44h20M137 52h13" />
        </g>

        <g transform="rotate(-14 82 62)">
          <rect className="crate__card crate__card--a" x="48" y="28" width="56" height="72" rx="8" style={{ fill: `url(#${uid}-card-a)` }} />
          <path className="crate__stripe" d="M56 46h38M56 55h28" />
          <circle className="crate__hole" cx="62" cy="72" r="4" />
          <rect className="crate__gloss" x="52" y="32" width="48" height="26" rx="6" style={{ fill: `url(#${uid}-gloss)` }} />
        </g>
        <g transform="rotate(12 122 66)">
          <rect className="crate__card crate__card--b" x="104" y="34" width="52" height="68" rx="8" style={{ fill: `url(#${uid}-card-b)` }} />
          <path className="crate__stripe" d="M112 52h34M112 61h22" />
          <path className="crate__bow" d="M127 80c-10-4-12-13-5-15 5-2 7 7 5 15Zm0 0c10-4 12-13 5-15-5-2-7 7-5 15Z" />
          <rect className="crate__gloss" x="108" y="38" width="44" height="24" rx="6" style={{ fill: `url(#${uid}-gloss)` }} />
        </g>
      </g>

      {/* The box */}
      <path className="crate__inner" d="M30 84h170l-6 18H36z" style={{ fill: `url(#${uid}-inner)` }} />
      <path className="crate__side" style={{ fill: `url(#${uid}-side)` }} d="M196 84l16 8-8 64a11 11 0 0 1-8 7z" />
      <path
        className="crate__body"
        style={{ fill: `url(#${uid}-crate)` }}
        d="M28 84h168l-7 62a12 12 0 0 1-12 11H47a12 12 0 0 1-12-11z"
      />
      <path className="crate__rim" style={{ fill: `url(#${uid}-rim)` }} d="M24 78h176a6 6 0 0 1 0 12H24a6 6 0 0 1 0-12z" />
      <path className="crate__slat" d="M42 142h136" />

      {/* Face */}
      <g className="crate__face">
        <path className="crate__brow" d="M73 95l21 7M147 95l-21 7" />
        {state === 'rest' ? (
          <>
            <path className="crate__lid-eye" d="M74 110c4.6-5.6 13.4-5.6 18 0" />
            <path className="crate__lid-eye" d="M128 110c4.6-5.6 13.4-5.6 18 0" />
          </>
        ) : (
          <>
            <ellipse className="crate__eye" cx="84" cy="110" rx="11" ry="12" />
            <ellipse className="crate__eye" cx="136" cy="110" rx="11" ry="12" />
            <circle className="crate__pupil" cx="86.5" cy="112" r="5.6" />
            <circle className="crate__pupil" cx="138.5" cy="112" r="5.6" />
            <circle className="crate__glint" cx="83.4" cy="108.4" r="2.1" />
            <circle className="crate__glint" cx="135.4" cy="108.4" r="2.1" />
          </>
        )}
        {state === 'cheer' ? (
          <path className="crate__smile crate__smile--open" d="M91 121c6.4 16 31.2 16 38 0z" />
        ) : state === 'empty' ? (
          <path className="crate__smile" d="M99 127h18" />
        ) : state === 'worried' ? (
          <path className="crate__smile" d="M97 128c3.5-3.6 7 3.6 10.5 0s7 3.6 10.5 0" />
        ) : state === 'done' ? (
          <path className="crate__smile" d="M97 126c5 4.4 20 4.4 26 0" />
        ) : (
          <path className="crate__smile" d="M96 126c5.4 6.8 22.6 6.8 28 0" />
        )}
        <ellipse className="crate__cheek" cx="62" cy="124" rx="9" ry="5.4" />
        <ellipse className="crate__cheek" cx="158" cy="124" rx="9" ry="5.4" />
      </g>

      {/* Empty wallet: the card slots stay, traced in dashed pencil */}
      <rect className="crate__ghost" x="76" y="40" width="60" height="54" rx="9" />
      <path className="crate__ghostLine" d="M86 58h38M86 68h26" />

      {/* Fully used: one inked USED stamp across the box */}
      <g className="crate__stamp" transform="rotate(-13 150 132)">
        <rect x="116" y="119" width="72" height="27" rx="5" />
        <path d="M125 132.5l5.5 5.5 12-13" />
        <path d="M150 125v16M157 125v16M164 125v16M171 125v16" />
      </g>

      <path className="crate__spark" d="M186 26l4 11.2 11.2 4-11.2 4-4 11.2-4-11.2-11.2-4 11.2-4z" />
      <path className="crate__spark crate__spark--small" d="M26 44l2.4 6.6 6.6 2.4-6.6 2.4-2.4 6.6-2.4-6.6-6.6-2.4 6.6-2.4z" />
    </svg>
  )
}

/**
 * The pouch character. Same body and zip pull in every pose, so it reads as one
 * mascot: 'open' sits ready with a card at the mouth, 'full' cheers after a
 * batch import with the tickets fanning out, 'empty' slumps with an open hand
 * and nothing inside.
 */
export function PouchScene({ state = 'open', className }: { state?: PouchState; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  return (
    <svg
      className={`pouch pouch--${state}${className ? ` ${className}` : ''}`}
      viewBox="0 0 200 176"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-body`} x1="0.2" y1="0" x2="0.55" y2="1">
          <stop offset="0" stopColor="var(--pouch-top)" />
          <stop offset="0.44" stopColor="var(--pouch-mid)" />
          <stop offset="0.82" stopColor="var(--pouch-low)" />
          <stop offset="1" stopColor="var(--pouch-edge)" />
        </linearGradient>
        <linearGradient id={`${uid}-card`} x1="0" y1="0" x2="0.75" y2="1">
          <stop offset="0" stopColor="var(--pouch-card-top)" />
          <stop offset="0.52" stopColor="var(--pouch-card-mid)" />
          <stop offset="1" stopColor="var(--pouch-card-low)" />
        </linearGradient>
        <linearGradient id={`${uid}-tab`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="var(--pouch-tab-top)" />
          <stop offset="1" stopColor="var(--pouch-tab-low)" />
        </linearGradient>
        <radialGradient id={`${uid}-sheen`} cx="0.32" cy="0.16" r="0.62">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="pouch__shadow" cx="100" cy="169" rx="66" ry="7" />
      {/* arm behind the body on the far side */}
      <path
        className="pouch__arm"
        d={
          state === 'full'
            ? 'M176 104c16-8 20-24 14-36'
            : state === 'empty'
              ? 'M178 120c14 6 18 20 12 32'
              : 'M176 106c16-2 24 8 24 18'
        }
      />
      {state !== 'empty' && (
        <path className="pouch__paper" d="M97 82c-3-14 9-26 4-40-3-9-14-11-19-4-4 5-1 12 6 11" />
      )}
      {state === 'full' && (
        <g className="pouch__tickets">
          <rect x="52" y="52" width="34" height="40" rx="4" transform="rotate(-12 69 72)" />
          <rect x="94" y="44" width="34" height="40" rx="4" />
          <rect x="130" y="54" width="30" height="38" rx="4" transform="rotate(13 145 73)" />
        </g>
      )}
      {state === 'open' && (
        <g transform="rotate(-12 74 66)">
          <rect className="pouch__card pouch__card--a" x="52" y="34" width="44" height="58" rx="6" style={{ fill: `url(#${uid}-card)` }} />
          <path className="pouch__stripe" d="M56 52h36" />
          <path className="pouch__stripe" d="M56 60h20" />
          <ellipse className="pouch__card-gloss" cx="66" cy="46" rx="9" ry="5" transform="rotate(-24 66 46)" />
        </g>
      )}
      <path
        className="pouch__body"
        style={{ fill: `url(#${uid}-body)` }}
        d={
          state === 'empty'
            ? 'M20 92h160l-14 58a11 11 0 0 1-10.6 8H44.6A11 11 0 0 1 34 150Z'
            : 'M20 84h160l-9 70a11 11 0 0 1-10.6 9H39.6A11 11 0 0 1 29 154Z'
        }
      />
      <ellipse className="pouch__sheen" cx="62" cy="104" rx="30" ry="14" style={{ fill: `url(#${uid}-sheen)` }} />
      <path className="pouch__shade" d={state === 'empty' ? 'M26 140h156l-8 8a12 12 0 0 1-9 6H44a11 11 0 0 1-10-6Z' : 'M26 146h156l-7 10a12 12 0 0 1-9 7H42a12 12 0 0 1-10-7Z'} />
      <path className="pouch__mouth" d={state === 'empty' ? 'M20 92c34 8 126 8 160 0' : 'M20 84h160'} />
      <rect className="pouch__pull" x={state === 'empty' ? 30 : 25} y={state === 'empty' ? 98 : 91} width="13" height="21" rx="6" style={{ fill: `url(#${uid}-tab)` }} />
      <path className="pouch__pull-line" d={state === 'empty' ? 'M36.5 104v9' : 'M31.5 97v9'} />

      {/* face */}
      <g className="pouch__face">
        {state === 'full' ? (
          <>
            <path d="M66 112c4-7 14-7 18 0" />
            <path d="M114 112c4-7 14-7 18 0" />
          </>
        ) : (
          <>
            <circle cx="75" cy="110" r="4.6" />
            <circle cx="123" cy="110" r="4.6" />
            <circle className="pouch__glint" cx="76.7" cy="108.2" r="1.5" />
            <circle className="pouch__glint" cx="124.7" cy="108.2" r="1.5" />
          </>
        )}
        <path
          className="pouch__smile"
          d={
            state === 'empty'
              ? 'M90 132c6-5 14-5 20 0'
              : state === 'full'
                ? 'M86 128c8 12 24 12 32 0'
                : 'M90 128c7 8 17 8 24 0'
          }
        />
      </g>
      <g className="pouch__cheeks">
        <ellipse cx="62" cy="124" rx="7" ry="4.4" />
        <ellipse cx="136" cy="124" rx="7" ry="4.4" />
      </g>

      {/* near arm, in front */}
      <path
        className="pouch__arm"
        d={
          state === 'full'
            ? 'M26 106c-8-14-6-28 6-38'
            : state === 'empty'
              ? 'M26 122c-12 8-14 22-6 32'
              : 'M26 112c-14 4-18 16-14 26'
        }
      />
      {/* after a batch save the near arm tucks a receipt into the mouth */}
      {state === 'full' && (
        <g className="pouch__tuck" transform="rotate(24 46 74)">
          <rect x="34" y="52" width="26" height="40" rx="3" />
          <path className="pouch__tuck-lines" d="M40 62h14M40 70h14M40 78h9" />
        </g>
      )}
      {state === 'full' && <path className="pouch__spark" d="M40 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" />}
      {state === 'empty' && <path className="pouch__spark" d="M164 58l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />}
      {state === 'open' && (
        <>
          <path className="pouch__spark" d="M160 34l3.6 9.4 9.4 3.6-9.4 3.6-3.6 9.4-3.6-9.4-9.4-3.6 9.4-3.6z" />
          <path className="pouch__spark pouch__spark--small" d="M150 66l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z" />
        </>
      )}
    </svg>
  )
}
