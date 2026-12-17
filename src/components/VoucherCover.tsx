import type { ReactNode } from 'react'
import type { Category } from '../types'
import { findBrand } from '../lib/brands'
import { brandColor } from '../lib/cards'
import { BrandLogo, isWordmark } from './BrandLogo'
import { BrandSeal, CardStock } from './CardStock'

type CoverArt = { src: string; alt: string }

import { CATEGORY_COVERS, MERCHANT_COVERS } from '../lib/art'
export { CATEGORY_COVERS, MERCHANT_COVERS }
export const COVER_W=312
export const COVER_H=208

export function coverFor(brand: string, category: Category): CoverArt & { known: boolean } {
  const entry = findBrand(brand)
  const art = entry ? MERCHANT_COVERS[entry.name] : undefined
  if (art) return { ...art, known: true }
  return { ...(CATEGORY_COVERS[category] ?? CATEGORY_COVERS.Other), known: false }
}

type Props = {
  brand: string
  category: Category
  /** Small suffix printed on the plate, e.g. the masked code tail. */
  suffix?: string
  /** Cover is a way to open the card: renders as a button. */
  onOpen?: () => void
  openLabel?: string
  /** Art only: no seal and no paper plate, for a card whose own panel carries
      the one brand badge and the merchant name. */
  bare?: boolean
  children?: ReactNode
  className?: string
}

/**
 * The top half of a voucher: merchant art, then the name on a paper plate.
 * The plate is always cream stock with ink type, so it reads on every tint.
 */
export function VoucherCover({ brand, category, suffix, onOpen, openLabel, bare = false, children, className }: Props) {
  const art = coverFor(brand, category)
  const entry = findBrand(brand)
  const tint = entry?.color ?? brandColor(brand)

  const inner = (
    <>
      <span className="cover__stage">
        <img
          className="cover__art"
          src={art.src}
          alt={art.alt}
          width={COVER_W}
          height={COVER_H}
          loading="eager"
          decoding="async"
        />
        <CardStock tint={tint} />
        {entry && !bare && (
          <BrandSeal label={brand} className="cover__seal">
            <BrandLogo brand={brand} size={26} />
          </BrandSeal>
        )}
      </span>
      {!bare && (
        <span className="cover__plate">
          <span
            className={`cover__mark${isWordmark(brand) ? ' cover__mark--word' : ''}`}
            style={{ '--mark-tint': tint } as React.CSSProperties}
          >
            <BrandLogo brand={brand} size={24} />
          </span>
          <span className="cover__name">{brand}</span>
          {suffix ? <span className="cover__suffix">{suffix}</span> : null}
        </span>
      )}
      {children}
    </>
  )

  const style = { '--cover-tint': tint } as React.CSSProperties

  if (onOpen) {
    return (
      <div className={`cover cover--button ${className ?? ''}`} style={style}>
        {inner}
        <button type="button" className="cover__hit" onClick={onOpen} aria-label={openLabel} />
      </div>
    )
  }

  return (
    <div className={`cover ${className ?? ''}`} style={style}>
      {inner}
    </div>
  )
}
