import type { ReactNode } from 'react'
import type { BandIcon } from '../lib/categories'

/**
 * One hand-drawn scene per category, for the shelf's category folders.
 * Everything is inline SVG in the same ink-outline style as the merchant
 * covers: a warm field, cream objects, one dark ground shadow. The art sits in
 * its own panel so voucher counts never land on it, and every object is drawn
 * to be recognisable at 104px with the folder name covered.
 */

type Props = {
  icon: BandIcon
  accent?: string
  /** Square edge in px. */
  size?: number
  className?: string
}

const INK = '#17110f'
const CREAM = '#fff8ef'
const BUTTER = '#ffe9a8'
const SKY = '#c9e8ff'
const SKY_DEEP = '#79b6de'
const MINT = '#d5f0d8'
const MINT_DEEP = '#8fd6b0'
const LEAF = '#94d7a4'
const CORAL = '#ffb9a0'
const CORAL_DEEP = '#ff8f6a'
const LILAC = '#d9c2ff'
const LILAC_DEEP = '#a98bdc'
const ROSE = '#ff8fae'
const RASPBERRY = '#e0447c'
const MANGO = '#ffc35a'
const MANGO_DEEP = '#f0a33a'
const BREAD = '#f4cd8c'

const ground = (y = 74) => (
  <ellipse cx="48" cy={y} rx="28" ry="4.5" fill={INK} opacity="0.13" />
)

export function CategoryArt({ icon, accent = 'var(--tone-shopping)', size = 60, className }: Props) {
  const id = `cat-${icon}`
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
      stroke={INK}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <radialGradient id={`${id}-glow`} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor={accent} stopOpacity="0.5" />
          <stop offset="1" stopColor={accent} stopOpacity="0.06" />
        </radialGradient>
        <pattern id={`${id}-dots`} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.6" cy="1.6" r="0.95" fill={INK} opacity="0.13" />
        </pattern>
        <filter id={`${id}-soft`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="1.6" stdDeviation="1.4" floodColor={INK} floodOpacity="0.22" />
        </filter>
      </defs>

      {/* A die-cut sticker: torn paper field, accent glow, halftone, gloss. */}
      <path
        d="M14 60c-4-18 6-40 34-40 26 0 36 18 34 38-2 19-17 26-35 26-17 0-29-6-33-24z"
        fill={`url(#${id}-glow)`}
        stroke="none"
      />
      <path
        d="M14 60c-4-18 6-40 34-40 26 0 36 18 34 38-2 19-17 26-35 26-17 0-29-6-33-24z"
        fill={`url(#${id}-dots)`}
        stroke="none"
      />
      <path
        d="M12 61c-5-20 7-43 36-43 28 0 39 20 37 41-2 21-19 29-38 29-19 0-31-7-35-27z"
        fill={CREAM}
        stroke={INK}
        strokeWidth="2.8"
        filter={`url(#${id}-soft)`}
      />
      <path
        d="M20 54c-2-14 8-30 28-31"
        stroke={CREAM}
        strokeWidth="4.6"
        opacity="0.9"
        strokeLinecap="round"
      />
      <g transform="translate(48 52) scale(1.08) translate(-48 -50)">{ART[icon]}</g>

      {/* Two sparkles read as a sticker finish, not decoration noise. */}
      <path d="M78 22l1.4 3.8 3.8 1.4-3.8 1.4L78 32.4l-1.4-3.8-3.8-1.4 3.8-1.4z" fill={BUTTER} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="19" cy="28" r="2.4" fill={ROSE} stroke={INK} strokeWidth="1.6" />
    </svg>
  )
}

const ART: Record<BandIcon, ReactNode> = {
  /* A coral noodle carton with chopsticks out of the top and two steam curls. */
  food: (
    <>
      {ground(81)}
      <path d="M31 41h34l-4 34a4.5 4.5 0 0 1-4.4 3.7H39.4A4.5 4.5 0 0 1 35 74z" fill={CORAL} />
      <path d="M31 41 36 32h24l5 9" fill={CREAM} />
      <path d="M31 41h34M36 32v9M60 32v9" />
      <path d="M37 55h22" opacity="0.45" />
      <path d="M39 62c2.4 3 5.6 3 8 0s5.6-3 8 0" />
      <g transform="rotate(-24 48 30)">
        <path d="M31 30h44" strokeWidth="3" />
        <path d="M34 22h40" strokeWidth="3" />
        <path d="M31 30h9M34 22h9" stroke={CORAL_DEEP} strokeWidth="4.4" />
      </g>
      <path d="M42 21c-3-4 3-6 0-11" opacity="0.45" />
      <path d="M54 21c-3-4 3-6 0-11" opacity="0.45" />
    </>
  ),

  /* A lilac hanger with a paper price tag swinging off the shoulder. */
  fashion: (
    <>
      {ground(78)}
      <path d="M48 19v6" />
      <path d="M48 25a5.5 5.5 0 1 0-5.5-5.5" />
      <path d="M48 25 21 44a3.5 3.5 0 0 0 2 6h50a3.5 3.5 0 0 0 2-6z" fill={LILAC} />
      <path d="M25 50h46" opacity="0.3" />
      <g transform="rotate(13 67 52)">
        <path d="M67 38v9" />
        <path d="M58 47h18l3 19H55z" fill={CREAM} />
        <circle cx="67" cy="52" r="1.8" fill={INK} stroke="none" />
        <path d="M61 58h12M61 62h8" opacity="0.5" />
      </g>
    </>
  ),

  /* A mint basket with a baguette and coriander peeking over the rim. */
  groceries: (
    <>
      {ground(80)}
      <g transform="rotate(-24 36 40)">
        <rect x="22" y="24" width="32" height="13" rx="6.5" fill={BREAD} />
        <path d="M31 28l3 5M39 28l3 5M47 28l2 4" opacity="0.55" />
      </g>
      <path d="M64 46c1-8 7-13 12-12" />
      <path d="M66 40c-5-3-4-9 1-9 4 0 5 5 2 7" fill={MINT} />
      <path d="M72 35c-1-5 5-8 8-4 2 4-3 7-5 4" fill={LEAF} />
      <path d="M24 45h49l-6 28a4 4 0 0 1-4 3.4H34a4 4 0 0 1-4-3.4z" fill={MINT} />
      <path d="M29 55h39M31 65h35M37 45l1.5 31M48 45v31M59 45l-1.5 31M67 45l-2.5 31" opacity="0.45" />
      <path d="M36 45v-4a12 12 0 0 1 24 0v4" />
    </>
  ),

  /* A mango parcel, taped shut, with a receipt curling out of the seam. */
  shopping: (
    <>
      {ground(81)}
      <path d="M24 42h48v29a5 5 0 0 1-5 5H29a5 5 0 0 1-5-5z" fill={MANGO} />
      <path d="M24 42 32 34h32l8 8" fill={BUTTER} />
      <path d="M24 42h48M32 34v8M64 34v8M48 34v8" />
      <path d="M48 42v34" opacity="0.35" strokeDasharray="3 4" />
      <path d="M31 56h12" opacity="0.4" />
      <path d="M24 60h48" opacity="0.25" />
      <path d="M55 34c3-6 10-4 11-11 1-6-5-8-7-4" fill={CREAM} />
      <path d="M59 27h9M59 31h7" opacity="0.55" />
      <path d="M60 34 56 38" />
      <circle cx="70" cy="46" r="4.5" fill={MANGO_DEEP} />
      <path d="M68 46l1.6 1.6L72.4 44" stroke={CREAM} />
    </>
  ),

  /* A sky-blue suitcase, luggage tag on the handle and a dotted route behind. */
  travel: (
    <>
      {ground(83)}
      <path d="M40 26v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" />
      <path d="M14 74c5-13 16-17 25-11" strokeDasharray="1 6" opacity="0.6" />
      <circle cx="14" cy="74" r="2.2" fill={SKY_DEEP} />
      <rect x="26" y="26" width="44" height="52" rx="7" fill={SKY} />
      <path d="M44 26h8v52h-8z" fill={SKY_DEEP} opacity="0.55" stroke="none" />
      <path d="M44 26v52M52 26v52" />
      <rect x="45" y="58" width="6" height="9" rx="1.6" fill={BUTTER} />
      <path d="M30 40h8M30 46h5" opacity="0.4" />
      <g transform="rotate(12 70 40)">
        <path d="M66 26v9" />
        <path d="M59 35h16l3 16H56z" fill={CREAM} />
        <circle cx="67" cy="39.5" r="1.8" fill={INK} stroke="none" />
        <path d="M61 44h11" opacity="0.5" />
      </g>
      <path d="M30 78h8M58 78h8" />
    </>
  ),

  /* A lilac compact, lid open, beside an upright lipstick. */
  beauty: (
    <>
      {ground(80)}
      <g transform="rotate(-14 40 62)">
        <ellipse cx="40" cy="66" rx="21" ry="8" fill={LILAC_DEEP} />
        <ellipse cx="40" cy="62" rx="21" ry="8" fill={LILAC} />
        <ellipse cx="40" cy="61" rx="13" ry="4.6" fill={CREAM} />
      </g>
      <g transform="rotate(-14 40 44)">
        <path d="M19 44a21 9 0 0 1 42 0v2H19z" fill={LILAC} />
        <path d="M24 43a16 6 0 0 1 32 0" fill={CREAM} />
        <path d="M31 40l5-2" stroke={CREAM} strokeWidth="3" />
      </g>
      <path d="M63 78V46" />
      <rect x="58" y="46" width="12" height="32" rx="3.4" fill={CREAM} />
      <path d="M58 54h12" />
      <path d="M60 46V31l8-5v20z" fill={ROSE} />
      <path d="M64 30l4-3" opacity="0.5" />
    </>
  ),

  /* A raspberry popcorn tub with a torn cinema ticket beside it. */
  fun: (
    <>
      {ground(81)}
      <g transform="rotate(-8 48 62)">
        <path d="M31 46h34l-4 30a4 4 0 0 1-4 3.6H39a4 4 0 0 1-4-3.6z" fill={RASPBERRY} />
        <path d="M40 48l-1.5 31M48 48v32M56 48l1.5 31" stroke={CREAM} opacity="0.75" />
        <path d="M31 46h34" />
        <circle cx="39" cy="42" r="5.5" fill={BUTTER} />
        <circle cx="48" cy="39" r="6.5" fill={CREAM} />
        <circle cx="57" cy="42" r="5" fill={BUTTER} />
        <circle cx="44" cy="44" r="4.5" fill={CREAM} />
        <circle cx="53" cy="45" r="4" fill={BUTTER} />
      </g>
      <g transform="rotate(14 73 40)">
        <path d="M62 26h22v15l-3 3 3 3v6H62z" fill={CREAM} />
        <path d="M67 33h12M67 39h9" opacity="0.5" />
        <path d="M62 26v28" strokeDasharray="2 3" opacity="0.5" />
      </g>
    </>
  ),

  /* A game controller held sideways. */
  games: (
    <>
      {ground(74)}
      <path d="M26 40h44c8 0 12 8 10 16s-8 12-14 8l-6-5H36l-6 5c-6 4-12 0-14-8s2-16 10-16z" fill={CREAM} />
      <path d="M36 48v10M31 53h10" />
      <circle cx="61" cy="50" r="3.2" fill={BUTTER} />
      <circle cx="68" cy="58" r="3.2" fill={CORAL_DEEP} />
      <path d="M48 40v-3" opacity="0.5" />
    </>
  ),

  /* Mint over-ear headphones with the cable coiled beside them. */
  electronics: (
    <>
      {ground(82)}
      <path d="M28 58V45a20 20 0 0 1 40 0v13" />
      <rect x="19" y="52" width="15" height="24" rx="7" fill={MINT} />
      <rect x="62" y="52" width="15" height="24" rx="7" fill={MINT} />
      <path d="M23 59v10M73 59v10" opacity="0.55" />
      <rect x="23" y="57" width="7" height="14" rx="3.5" fill={MINT_DEEP} />
      <rect x="66" y="57" width="7" height="14" rx="3.5" fill={MINT_DEEP} />
      <path d="M70 52c1-7 7-9 10-4" opacity="0.7" />
      <path d="M28 47c8-9 32-9 40 0" opacity="0.3" />
      <path d="M60 78c-5 0-6-6-1-7s7 3 4 6-8 1-7-3" />
      <rect x="26" y="78" width="9" height="4" rx="2" fill={INK} stroke="none" opacity="0.6" />
    </>
  ),

  /* A phone showing a grid of app tiles. */
  apps: (
    <>
      {ground(74)}
      <path d="M32 22h32v52H32z" fill={CREAM} />
      <path d="M38 30h8v8h-8zM50 30h8v8h-8zM38 42h8v8h-8z" fill={SKY} />
      <path d="M50 42h8v8h-8z" fill={BUTTER} />
      <path d="M38 54h8v8h-8z" fill={MINT} />
      <path d="M50 54h8v8h-8z" fill={CORAL} />
      <path d="M44 26h8" />
      <circle cx="66" cy="24" r="6" fill={CORAL_DEEP} />
      <path d="M66 21v3l2 2" stroke={CREAM} />
    </>
  ),

  /* An open crate with a loose voucher and a question tag. */
  other: (
    <>
      {ground(74)}
      <path d="M26 42h44v26H26z" fill={CREAM} />
      <path d="M26 42 36 32h24l10 10" fill={CREAM} />
      <path d="M26 42h44M36 32v10M60 32v10" opacity="0.5" />
      <path d="M38 50h16" opacity="0.4" />
      <g transform="rotate(-14 55 50)">
        <path d="M48 44h20v12H48z" fill={BUTTER} />
        <path d="M52 50h12" />
      </g>
      <path d="M66 30l3 3-3 3-3-3z" fill={CORAL_DEEP} />
    </>
  ),
}
