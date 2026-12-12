/**
 * A small character peeking over the lower edge of a folder's artwork: one ink
 * head with a dot-eye face, plus one accessory per pose so a shelf never shows
 * the same sticker twice in a row of six. Drawn bold enough to read at 30px on
 * a 173px folder, and it sits on the picture, never on a name or a balance.
 */

export type PeekPose = 0 | 1 | 2

/** Stable per brand, so a folder keeps the same sticker between visits. */
export function peekPose(key: string): PeekPose {
  let hash = 0
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997
  return (hash % 3) as PeekPose
}

const INK = '#1A1512'
const CREAM = '#FFF7F2'
const BUTTER = '#FFD426'
const SKY = '#4FE3FF'
const CORAL = '#FF6A1F'

export function PeekDoodle({ pose }: { pose: PeekPose }) {
  return (
    <svg viewBox="0 0 44 34" width="34" height="26" focusable="false" aria-hidden="true">
      {/* the head, always the same so the shelf reads as one family */}
      <path
        d="M10 20a12 12 0 1 1 24 0v12H10Z"
        fill={CREAM}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="21" r="2" fill={INK} />
      <circle cx="27" cy="21" r="2" fill={INK} />
      <path d="M19 26c1.8 1.8 4.2 1.8 6 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />

      {pose === 0 && (
        /* a hand waving from behind the edge */
        <g>
          <path
            d="M35 27v-4.5a2.6 2.6 0 0 1 5.2 0V27"
            fill={BUTTER}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M37 18.5V15M39.6 19l1.8-2.6" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {pose === 1 && (
        /* a party hat */
        <path d="M22 9 16 16h12Z" fill={SKY} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      )}

      {pose === 2 && (
        /* a gift tag on a string */
        <g>
          <path d="M22 7c0-2 2-3 3.4-1.6" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M25 7h6l4 4-4 4h-6Z" fill={CORAL} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="27.5" cy="11" r="1.4" fill={CREAM} stroke={INK} strokeWidth="1.6" />
        </g>
      )}
    </svg>
  )
}
