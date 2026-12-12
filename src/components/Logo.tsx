type Props = {
  size?: number
  className?: string
  /** Decorative when the wordmark already says the name. */
  labelled?: boolean
}

/**
 * Card Crate's own mark: an open crate, its flaps folded back, a gift card
 * standing up inside. The same drawing is the app icon, the header mark and
 * the Home crate, and every colour comes from the mark tokens (mango body,
 * apricot card), so light and dark are one drawing.
 */
export function CrateMark({ size = 28, className, labelled = false }: Props) {
  return (
    <svg
      className={`mark${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={labelled ? 'img' : 'presentation'}
      aria-label={labelled ? 'Card Crate' : undefined}
      aria-hidden={labelled ? undefined : true}
      focusable="false"
    >
      <g transform="rotate(-7 24 16)">
        <rect className="mark__ticket" x="16.5" y="7.5" width="15" height="13" rx="2.5" />
        <path className="mark__perf" d="M21 10.5v6.5" />
      </g>
      <path className="mark__flap" d="M10 21.5 15.5 13h17l5.5 8.5Z" />
      <path className="mark__flap" d="M9.5 21.5 3 15.5l8.5 3.2Z" />
      <path className="mark__flap" d="M38.5 21.5 45 15.5l-8.5 3.2Z" />
      <rect className="mark__body" x="7.5" y="21" width="33" height="19" rx="3.5" />
      <path className="mark__slat" d="M11 27.2h26" />
      <path className="mark__slat" d="M11 33.4h26" />
    </svg>
  )
}
