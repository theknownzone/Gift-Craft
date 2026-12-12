import type { CSSProperties } from 'react'

/**
 * The physical layer of a gift card: fine paper grain, a directional sheen, a
 * bevelled edge and a folded corner. It sits over the merchant artwork and
 * under every printed word, so amounts, codes and labels stay perfectly clean.
 *
 * Everything here is static paint — one small tiled noise bitmap and a handful
 * of gradients — so a shelf of twelve cards costs no animation frames.
 */
export function CardStock({ tint, className }: { tint?: string; className?: string }) {
  return (
    <span
      className={`cardstock${className ? ` ${className}` : ''}`}
      style={tint ? ({ '--stock-tint': tint } as CSSProperties) : undefined}
      aria-hidden="true"
    >
      <span className="cardstock__sheen" />
      <span className="cardstock__bevel" />
      <span className="cardstock__edge" />
      <span className="cardstock__grain" />
      <span className="cardstock__dots" />
      <span className="cardstock__fold" />
    </span>
  )
}

/**
 * The merchant's own mark on a foil disc: the logo keeps its official
 * proportions and colours, the ring carries the brand hue.
 */
export function BrandSeal({
  children,
  label,
  className,
}: {
  children: React.ReactNode
  label?: string
  className?: string
}) {
  return (
    <span
      className={`seal${className ? ` ${className}` : ''}`}
      title={label}
      aria-hidden="true"
    >
      <span className="seal__face">{children}</span>
    </span>
  )
}
