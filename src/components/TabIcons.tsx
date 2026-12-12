/**
 * The five tab stickers. Each is drawn here, not fetched: a two-tone gradient
 * fill, one ink outline at the same weight as the rest of the app, and a small
 * light stroke on top so the shape still reads at 22px on a phone.
 */
type Props = { size?: number; className?: string }

const INK = '#1A1512'

export function HomeTabIcon({ size = 22, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tab-home-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFC078" />
          <stop offset="1" stopColor="#F5924B" />
        </linearGradient>
        <linearGradient id="tab-home-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF9B8A" />
          <stop offset="1" stopColor="#E2574C" />
        </linearGradient>
      </defs>
      {/* the two vouchers standing up in the open crate */}
      <rect x="5.4" y="2.6" width="5.6" height="7.4" rx="1.1" fill="url(#tab-home-b)" stroke={INK} strokeWidth="1.3" transform="rotate(-9 8.2 6.3)" />
      <rect x="12.4" y="2.1" width="5.6" height="7.6" rx="1.1" fill="url(#tab-home-a)" stroke={INK} strokeWidth="1.3" transform="rotate(8 15.2 5.9)" />
      {/* crate front and sides */}
      <path d="M3.4 9.6h17.2l-1.5 9.6a2 2 0 0 1-2 1.7H6.9a2 2 0 0 1-2-1.7L3.4 9.6Z" fill="url(#tab-home-a)" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M3.4 12.9h17.2" stroke={INK} strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
      <path d="M10.4 12.9h3.2v3.4h-3.2z" fill="#FFF7F2" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M4.8 9.6 3.2 6.6M19.2 9.6l1.6-3" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function ShelfTabIcon({ size = 22, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tab-shelf-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D8C6FF" />
          <stop offset="1" stopColor="#A98BF2" />
        </linearGradient>
        <linearGradient id="tab-shelf-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C0A6FF" />
          <stop offset="1" stopColor="#8B4DFF" />
        </linearGradient>
      </defs>
      {/* the back folder, then the one in front with its projecting tab */}
      <path d="M6.6 6.1h4.2l1.5 2.1h6.1a1.6 1.6 0 0 1 1.6 1.6v2.4H6.6V6.1Z" fill="url(#tab-shelf-a)" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M2.6 10.2h5.8l1.4 2h8.4a1.6 1.6 0 0 1 1.6 1.6v5.4a1.6 1.6 0 0 1-1.6 1.6H4.2a1.6 1.6 0 0 1-1.6-1.6v-9Z" fill="url(#tab-shelf-b)" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M2.9 15.6h18.1" stroke={INK} strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

export function ScanTabIcon({ size = 22, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tab-scan-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFD426" />
          <stop offset="1" stopColor="#FF8A3D" />
        </linearGradient>
        <linearGradient id="tab-scan-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF8A3D" />
          <stop offset="1" stopColor="#E03B2C" />
        </linearGradient>
      </defs>
      <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="4.6" fill="url(#tab-scan-a)" stroke={INK} strokeWidth="1.4" />
      {/* the four corners of the frame */}
      <path
        d="M7 9.2V7.6a.6.6 0 0 1 .6-.6h1.6M16.4 7h-.6.6-.6m.6 0h.5a.6.6 0 0 1 .6.6v1.6M7 14.8v1.6a.6.6 0 0 0 .6.6h1.6M16.4 17h.5a.6.6 0 0 0 .6-.6v-1.6"
        fill="none"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* the code being scanned */}
      <path d="M8.4 11.2h1.5M11.2 9.9v4.4M13.4 10.8v2.6M15.6 9.9v4.4" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M2.9 6.4h18.2v4.4H2.9z" fill="url(#tab-scan-b)" opacity="0.9" />
      <path d="M2.9 10.8h18.2" stroke={INK} strokeWidth="1.3" />
    </svg>
  )
}

export function InsightsTabIcon({ size = 22, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tab-ins-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A8F0D4" />
          <stop offset="1" stopColor="#4FCBA0" />
        </linearGradient>
        <linearGradient id="tab-ins-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7FE6BE" />
          <stop offset="1" stopColor="#1F9C74" />
        </linearGradient>
      </defs>
      <rect x="2.6" y="6.4" width="18.8" height="15" rx="3.4" fill="url(#tab-ins-a)" stroke={INK} strokeWidth="1.4" />
      <path d="M5.6 17.9v-3.1M9.4 17.9v-5.4M13.2 17.9v-2.2M17 17.9v-7.3" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      <rect x="8.2" y="3" width="7.6" height="3.4" rx="1.2" fill="url(#tab-ins-b)" stroke={INK} strokeWidth="1.3" />
      <path d="M5.4 11.9l3.6-2.1 3.4 1.6 4.4-3.6" stroke={INK} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.6" />
    </svg>
  )
}

export function SettingsTabIcon({ size = 22, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="tab-set-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFE6FF" />
          <stop offset="1" stopColor="#6FB8E8" />
        </linearGradient>
        <linearGradient id="tab-set-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A6DCFF" />
          <stop offset="1" stopColor="#3E8FC9" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="9.2" fill="url(#tab-set-a)" stroke={INK} strokeWidth="1.4" />
      {/* the dial's ticks, skipped where the pointer sits */}
      <path
        d="M12 4.6v2M17.4 6.6l-1.2 1.6M19.4 12h-2M17.4 17.4l-1.6-1.2M12 19.4v-2M6.6 17.4l1.2-1.6M4.6 12h2M6.6 6.6l1.6 1.2"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="12" cy="12" r="4.4" fill="url(#tab-set-b)" stroke={INK} strokeWidth="1.4" />
      <path d="M12 12l2.9-2.9" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="12" r="1.1" fill="#FFF7F2" stroke={INK} strokeWidth="1" />
    </svg>
  )
}
