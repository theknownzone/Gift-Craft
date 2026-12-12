import type { ReactNode } from 'react'

/**
 * Glossy prop stickers: gift, lollipop, smiley and a paper bill. They are
 * drawn with gradients, a specular highlight and a contact shadow so they read
 * as small 3D objects rather than ink outlines, and they are decoration only —
 * every one is aria-hidden at the call site.
 */

const shadow = (cx: number, cy: number, rx: number) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.2} fill="#241008" opacity="0.18" />
)

function GiftShapes() {
  return (
    <>
      <defs>
        <linearGradient id="p3-gift" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8f6a" />
          <stop offset="0.55" stopColor="#f2542d" />
          <stop offset="1" stopColor="#c22e12" />
        </linearGradient>
        <linearGradient id="p3-gift-lid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9d7e" />
          <stop offset="1" stopColor="#e0432a" />
        </linearGradient>
        <linearGradient id="p3-cream" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff8ee" />
          <stop offset="1" stopColor="#f0dcb8" />
        </linearGradient>
        <radialGradient id="p3-sheen" cx="0.3" cy="0.2" r="0.55">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {shadow(48, 87, 27)}
      <rect x="20" y="44" width="56" height="40" rx="6" fill="url(#p3-gift)" />
      <rect x="16" y="36" width="64" height="15" rx="4" fill="url(#p3-gift-lid)" />
      <rect x="41" y="36" width="14" height="48" fill="url(#p3-cream)" />
      <rect x="16" y="40" width="64" height="7" fill="url(#p3-cream)" opacity="0.95" />
      <ellipse cx="35" cy="30" rx="13" ry="8" fill="url(#p3-cream)" transform="rotate(-18 35 30)" />
      <ellipse cx="61" cy="30" rx="13" ry="8" fill="url(#p3-cream)" transform="rotate(18 61 30)" />
      <circle cx="48" cy="31" r="5.5" fill="#fff4e6" />
      <rect x="20" y="44" width="56" height="40" rx="6" fill="url(#p3-sheen)" />
    </>
  )
}

function PopShapes() {
  return (
    <>
      <defs>
        <radialGradient id="p3-pop" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ff9fbc" />
          <stop offset="0.55" stopColor="#ff4d84" />
          <stop offset="1" stopColor="#c9205c" />
        </radialGradient>
        <linearGradient id="p3-stick" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff8ee" />
          <stop offset="1" stopColor="#e6cfa8" />
        </linearGradient>
        <radialGradient id="p3-pop-shine" cx="0.3" cy="0.25" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {shadow(50, 88, 20)}
      <rect x="44" y="56" width="8" height="32" rx="4" fill="url(#p3-stick)" />
      <circle cx="48" cy="40" r="27" fill="url(#p3-pop)" />
      <path
        d="M48 20a20 20 0 1 0 14 6"
        fill="none"
        stroke="#fff6ea"
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M48 31a9 9 0 1 1 8 4"
        fill="none"
        stroke="#fff6ea"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.9"
      />
      <circle cx="48" cy="40" r="27" fill="url(#p3-pop-shine)" />
      <ellipse cx="37" cy="27" rx="8" ry="5" fill="#fff" opacity="0.65" transform="rotate(-28 37 27)" />
    </>
  )
}

function SmileShapes() {
  return (
    <>
      <defs>
        <radialGradient id="p3-smile" cx="0.35" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#fff3a0" />
          <stop offset="0.6" stopColor="#ffcf3f" />
          <stop offset="1" stopColor="#f0a000" />
        </radialGradient>
        <radialGradient id="p3-smile-shine" cx="0.32" cy="0.22" r="0.45">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {shadow(48, 86, 25)}
      <circle cx="48" cy="44" r="31" fill="url(#p3-smile)" />
      <ellipse cx="31" cy="52" rx="5" ry="3.4" fill="#ff8fa3" opacity="0.8" />
      <ellipse cx="65" cy="52" rx="5" ry="3.4" fill="#ff8fa3" opacity="0.8" />
      <ellipse cx="39" cy="41" rx="3.1" ry="4.4" fill="#2a1a0c" />
      <ellipse cx="57" cy="41" rx="3.1" ry="4.4" fill="#2a1a0c" />
      <path d="M36 52q12 10 24 0" fill="none" stroke="#2a1a0c" strokeWidth="4" strokeLinecap="round" />
      <circle cx="48" cy="44" r="31" fill="url(#p3-smile-shine)" />
      <ellipse cx="35" cy="29" rx="9" ry="6" fill="#fff" opacity="0.6" transform="rotate(-25 35 29)" />
    </>
  )
}

function BillShapes() {
  return (
    <>
      <defs>
        <linearGradient id="p3-bill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="0.6" stopColor="#f6e6c8" />
          <stop offset="1" stopColor="#e8d2ab" />
        </linearGradient>
        <linearGradient id="p3-stamp" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7ef0be" />
          <stop offset="1" stopColor="#25b57e" />
        </linearGradient>
      </defs>
      {shadow(48, 84, 26)}
      <path
        d="M26 18h40a8 8 0 0 1 8 8v40a6 6 0 0 1-9 5l-5-3-8 3-8-3-8 3-6-3a6 6 0 0 1-4-6V26a8 8 0 0 1 8-8Z"
        fill="url(#p3-bill)"
      />
      <path d="M18 26a8 8 0 0 1 8-8h6v52l-8-3a6 6 0 0 1-6-6Z" fill="#fff" opacity="0.35" />
      <rect x="34" y="32" width="26" height="3.4" rx="1.7" fill="#1c1610" opacity="0.28" />
      <rect x="34" y="41" width="34" height="3.4" rx="1.7" fill="#1c1610" opacity="0.2" />
      <rect x="34" y="50" width="20" height="3.4" rx="1.7" fill="#1c1610" opacity="0.2" />
      <circle cx="58" cy="62" r="9" fill="url(#p3-stamp)" />
      <path d="M54 62.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 18h20L26 42Z" fill="#fff" opacity="0.45" />
    </>
  )
}

const frame = (className: string | undefined, children: ReactNode) => (
  <svg className={className} viewBox="0 0 96 96" focusable="false" aria-hidden="true">
    {children}
  </svg>
)

export function Gift3D({ className }: { className?: string }) {
  return frame(className, <GiftShapes />)
}

export function Pop3D({ className }: { className?: string }) {
  return frame(className, <PopShapes />)
}

export function Smile3D({ className }: { className?: string }) {
  return frame(className, <SmileShapes />)
}

export function Bill3D({ className }: { className?: string }) {
  return frame(className, <BillShapes />)
}

/** Gift, smiley and lollipop tucked together: the Home header sticker. */
export function HomeHeadProps({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 104" focusable="false" aria-hidden="true">
      <g transform="translate(-4 26) scale(0.62)">
        <GiftShapes />
      </g>
      <g transform="translate(40 -2) scale(0.6)">
        <PopShapes />
      </g>
      <g transform="translate(56 44) scale(0.46)">
        <SmileShapes />
      </g>
    </svg>
  )
}
