import type { ReactNode } from 'react'
import type { Category } from '../types'
import { findBrand } from '../lib/brands'
import { brandColor } from '../lib/cards'
import { BrandLogo, isWordmark } from './BrandLogo'
import { BrandSeal, CardStock } from './CardStock'

type CoverArt = { src: string; alt: string }

/**
 * Hand-drawn covers, one illustration per merchant, bundled under /covers.
 * Same frame, same ink line, same cream stock; only the composition changes.
 */
export const COVER_W = 390
export const COVER_H = 220

export const MERCHANT_COVERS: Record<string, CoverArt> = {
  Blinkit: {
    src: '/covers/blinkit.svg',
    alt: 'A butter-yellow grocery tote with leafy greens and a baguette peeking over the rim',
  },
  Zepto: {
    src: '/covers/zepto.svg',
    alt: 'A violet delivery crate in three-quarter view with a milk carton leaning out',
  },
  Croma: {
    src: '/covers/croma.svg',
    alt: 'Headphones with the cable looping around a price tag',
  },
  MakeMyTrip: {
    src: '/covers/makemytrip.svg',
    alt: 'A cream suitcase on wheels with a boarding pass sticking out of it',
  },
  Zomato: {
    src: '/covers/zomato.svg',
    alt: 'A red takeaway bag leaning forward with a curling receipt at its edge',
  },
  Swiggy: {
    src: '/covers/swiggy.svg',
    alt: 'An orange delivery scooter seen from the side with a rear food bag',
  },
  Amazon: {
    src: '/covers/amazon.svg',
    alt: 'A kraft parcel with an open folded flap and a dangling gift tag',
  },
  Flipkart: {
    src: '/covers/flipkart.svg',
    alt: 'A blue and yellow shopping bag with tissue paper beside a paler bag',
  },
  BookMyShow: {
    src: '/covers/bookmyshow.svg',
    alt: 'Two overlapping cinema tickets with a torn stub and a projector beam',
  },
  Starbucks: {
    src: '/covers/starbucks.svg',
    alt: 'A close-cropped coffee cup with a textured sleeve and a steam doodle',
  },
  Myntra: {
    src: '/covers/myntra.svg',
    alt: 'A cream dress on a wooden hanger with a swinging price tag',
  },
  Nykaa: {
    src: '/covers/nykaa.svg',
    alt: 'An open lipstick beside a round compact',
  },
  BigBasket: {
    src: '/covers/bigbasket.svg',
    alt: 'A wire basket with leafy greens and a milk bottle peeking over the rim',
  },
  Lenskart: {
    src: '/covers/lenskart.svg',
    alt: 'Round spectacles with a cleaning cloth tucked through one arm',
  },
}

const CATEGORY_COVERS: Record<Category, CoverArt> = {
  Food: { src: '/covers/cat-food.svg', alt: 'A noodle bowl with steam and chopsticks' },
  Fashion: { src: '/covers/cat-fashion.svg', alt: 'A dress on a hanger with a price tag' },
  Groceries: { src: '/covers/cat-groceries.svg', alt: 'A woven grocery basket with greens' },
  Shopping: { src: '/covers/cat-shopping.svg', alt: 'A paper shopping bag with a price tag' },
  Travel: { src: '/covers/cat-travel.svg', alt: 'A paper plane with a dashed flight path' },
  Beauty: { src: '/covers/cat-beauty.svg', alt: 'A dropper bottle with a leaf' },
  Electronics: { src: '/covers/cat-electronics.svg', alt: 'An open laptop with a charger cable' },
  Entertainment: { src: '/covers/cat-entertainment.svg', alt: 'A film clapperboard with a star' },
  Gaming: { src: '/covers/cat-gaming.svg', alt: 'A game controller with two round buttons' },
  Apps: { src: '/covers/cat-apps.svg', alt: 'A phone showing a grid of app tiles' },
  Other: { src: '/covers/cat-other.svg', alt: 'An envelope with a voucher peeking out' },
}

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
          loading="lazy"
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
