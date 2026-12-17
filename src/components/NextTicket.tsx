import {coverFor} from './VoucherCover'
import type { CSSProperties, ReactNode } from 'react'
import React from 'react'
import type { GiftCard, Category } from '../types'
import type { Translate } from '../lib/i18n'
import { daysUntil, money } from '../lib/cards'
import { brandColor, findBrand } from '../lib/brands'
import { paletteStyle } from '../lib/brandPalette'
import { BrandLogo } from './BrandLogo'
import { ArrowIcon } from './Icons'

const INK = '#1C1610'
const PAPER = '#FFF7F2'

type ArtProps = { brand: string; category: Category }

/** One polished illustration per ticket, drawn at the same line weight. */
function TicketArtSvg({ defs, children }: { defs: (uid: string) => ReactNode; children: (uid: string) => ReactNode }) {
  const uid = React.useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 120 150" role="img" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${uid}-glow`} cx="0.4" cy="0.3" r="0.85">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-lift`} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor={INK} floodOpacity="0.26" />
        </filter>
        {defs(uid)}
      </defs>
      <circle cx="58" cy="78" r="52" fill={`url(#${uid}-glow)`} />
      <ellipse cx="60" cy="136" rx="40" ry="8" fill={INK} opacity="0.12" />
      {children(uid)}
    </svg>
  )
}

function ZomatoArt() {
  return (
    <TicketArtSvg
      defs={(uid) => (
        <>
          <linearGradient id={`${uid}-bag`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4586A" />
            <stop offset="100%" stopColor="#C22836" />
          </linearGradient>
          <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF7B88" />
            <stop offset="100%" stopColor="#E23744" />
          </linearGradient>
        </>
      )}
    >
      {(uid) => (
        <g filter={`url(#${uid}-lift)`}>
          <path d="M34 44h52l-5 84a6 6 0 0 1-6 5H45a6 6 0 0 1-6-5z" fill={`url(#${uid}-bag)`} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M34 44h52l-1.4 16H35.4z" fill={`url(#${uid}-band)`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M38 47l1.2 10M74 47l1.2 10" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
          <path d="M42 60h36" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity="0.35" />
          <path d="M52 44l-2-9 10 5 10-5-2 9" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M74 26l22 3-3 34 12 5-15 7-13-7 11-4 2-27-16-2z" fill={PAPER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M85 40h9M84 48h9M83 56h8" stroke={INK} strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
          <circle cx="60" cy="92" r="9" fill={PAPER} stroke={INK} strokeWidth="2.2" />
          <path d="M56 92l3 3 5-6" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </TicketArtSvg>
  )
}

function NykaaArt() {
  return (
    <TicketArtSvg
      defs={(uid) => (
        <>
          <linearGradient id={`${uid}-tube`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F7D3E8" />
            <stop offset="100%" stopColor="#E8AECF" />
          </linearGradient>
          <linearGradient id={`${uid}-bullet`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F06BB0" />
            <stop offset="100%" stopColor="#C41371" />
          </linearGradient>
          <radialGradient id={`${uid}-lid`} cx="0.35" cy="0.3" r="1">
            <stop offset="0%" stopColor="#EAD7FB" />
            <stop offset="100%" stopColor="#BFA3EF" />
          </radialGradient>
        </>
      )}
    >
      {(uid) => (
        <g filter={`url(#${uid}-lift)`}>
          <g transform="rotate(-18 58 96)">
            <rect x="46" y="72" width="24" height="54" rx="5" fill={`url(#${uid}-tube)`} stroke={INK} strokeWidth="2.4" />
            <rect x="46" y="86" width="24" height="8" fill={`url(#${uid}-bullet)`} stroke={INK} strokeWidth="2.2" />
            <path d="M50 72V58h16v14" fill={`url(#${uid}-bullet)`} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M52 58l2-10h8l2 10z" fill="#B4126B" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M50 76v46" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
          </g>
          <g>
            <ellipse cx="66" cy="44" rx="30" ry="20" fill={`url(#${uid}-lid)`} stroke={INK} strokeWidth="2.6" />
            <ellipse cx="66" cy="41" rx="26" ry="16" fill="#E4D2FB" stroke={INK} strokeWidth="2" />
            <path d="M50 36c6-6 20-8 29-4" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" opacity="0.9" />
            <rect x="62" y="58" width="10" height="6" rx="2" fill="#C9A2F5" stroke={INK} strokeWidth="2" />
          </g>
        </g>
      )}
    </TicketArtSvg>
  )
}

function CategoryArt({ category }: { category: Category }) {
  switch (category) {
    case 'Beauty':
      return <NykaaArt />
    case 'Travel':
      return (
        <TicketArtSvg
          defs={(uid) => (
            <>
              <linearGradient id={`${uid}-case`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7DEBFF" />
                <stop offset="100%" stopColor="#2CC5E8" />
              </linearGradient>
              <linearGradient id={`${uid}-pocket`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EAF8FF" />
                <stop offset="100%" stopColor="#C2E9F7" />
              </linearGradient>
            </>
          )}
        >
          {(uid) => (
            <g filter={`url(#${uid}-lift)`}>
              <rect x="40" y="46" width="52" height="76" rx="10" fill={`url(#${uid}-case)`} stroke={INK} strokeWidth="2.6" />
              <path d="M56 46V36h20v10" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
              <path d="M44 52l3 62" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" opacity="0.5" />
              <path d="M40 68h52" stroke={INK} strokeWidth="2.2" opacity="0.5" />
              <rect x="52" y="86" width="28" height="18" rx="4" fill={`url(#${uid}-pocket)`} stroke={INK} strokeWidth="2.2" />
              <path d="M42 122h14M66 122h14" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
        </TicketArtSvg>
      )
    case 'Entertainment':
      return (
        <TicketArtSvg
          defs={(uid) => (
            <linearGradient id={`${uid}-tub`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF6EA5" />
              <stop offset="100%" stopColor="#E42A77" />
            </linearGradient>
          )}
        >
          {(uid) => (
            <g filter={`url(#${uid}-lift)`}>
              <path d="M44 52h34l-4 60H48z" fill={`url(#${uid}-tub)`} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
              <path d="M44 52l-4-10 12 4 8-4 8 4 12-4-4 10" fill="#FFD426" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
              <path d="M50 60l2 44" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.4" />
              <circle cx="56" cy="72" r="5" fill={PAPER} stroke={INK} strokeWidth="2" />
              <circle cx="70" cy="84" r="5" fill={PAPER} stroke={INK} strokeWidth="2" />
              <circle cx="58" cy="98" r="5" fill={PAPER} stroke={INK} strokeWidth="2" />
            </g>
          )}
        </TicketArtSvg>
      )
    case 'Electronics':
      return (
        <TicketArtSvg
          defs={(uid) => (
            <>
              <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A7F0D6" />
                <stop offset="100%" stopColor="#5FCBA6" />
              </linearGradient>
              <linearGradient id={`${uid}-cup`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#77E0BC" />
                <stop offset="100%" stopColor="#3FAF8C" />
              </linearGradient>
            </>
          )}
        >
          {(uid) => (
            <g filter={`url(#${uid}-lift)`}>
              <path d="M40 62a22 22 0 0 1 40 0v28a16 16 0 0 1-32 0z" fill={`url(#${uid}-band)`} stroke={INK} strokeWidth="2.6" />
              <rect x="34" y="62" width="16" height="30" rx="8" fill={`url(#${uid}-cup)`} stroke={INK} strokeWidth="2.4" />
              <rect x="70" y="62" width="16" height="30" rx="8" fill={`url(#${uid}-cup)`} stroke={INK} strokeWidth="2.4" />
              <path d="M38 66l1 20" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
              <path d="M84 108c14 2 16 14 4 18" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
            </g>
          )}
        </TicketArtSvg>
      )
    case 'Shopping':
    case 'Groceries':
    case 'Fashion':
      return (
        <TicketArtSvg
          defs={(uid) => (
            <linearGradient id={`${uid}-carton`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFC76E" />
              <stop offset="100%" stopColor="#F79A2E" />
            </linearGradient>
          )}
        >
          {(uid) => (
            <g filter={`url(#${uid}-lift)`}>
              <rect x="38" y="50" width="50" height="70" rx="6" fill={`url(#${uid}-carton)`} stroke={INK} strokeWidth="2.6" />
              <path d="M63 50v70" stroke={INK} strokeWidth="2.2" opacity="0.55" />
              <path d="M38 72h50" stroke={INK} strokeWidth="2.2" opacity="0.55" />
              <path d="M42 54l1.4 60" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
              <path d="M80 60l16 6-8 20 10 4-13 5-9-6 9-4 5-15-13-4z" fill={PAPER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            </g>
          )}
        </TicketArtSvg>
      )
    default:
      return (
        <TicketArtSvg
          defs={(uid) => (
            <linearGradient id={`${uid}-box`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE05C" />
              <stop offset="100%" stopColor="#F5C211" />
            </linearGradient>
          )}
        >
          {(uid) => (
            <g filter={`url(#${uid}-lift)`}>
              <rect x="36" y="58" width="52" height="62" rx="8" fill={`url(#${uid}-box)`} stroke={INK} strokeWidth="2.6" />
              <path d="M36 74h52M62 58v62" stroke="#E03B2C" strokeWidth="6" opacity="0.85" />
              <path d="M42 62l1.2 52" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.5" />
              <path d="M56 58c0-8 12-8 12 0 0-8 12-8 12 0-2 10-12 12-12 12s-10-2-12-12z" fill="#E03B2C" stroke={INK} strokeWidth="2.2" />
            </g>
          )}
        </TicketArtSvg>
      )
  }
}

function TicketArt({ brand, category }: ArtProps) {
  const art = coverFor(brand, category)
  if (art.src.endsWith(".webp")) return <img src={art.src} alt="" decoding="async" className="ticketPhoto" />
  const entry = findBrand(brand)
  if (entry?.name === 'Zomato') return <ZomatoArt />
  if (entry?.name === 'Nykaa') return <NykaaArt />
  return <CategoryArt category={category} />
}

function dueWord(card: GiftCard): string {
  const left = daysUntil(card.expiry)
  if (left <= 0) return 'Today'
  if (left === 1) return 'Tomorrow'
  if (left <= 7) return `In ${left} days`
  return `Exp ${card.expiry ? new Date(card.expiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'soon'}`
}

type Props = {
  card: GiftCard
  t: Translate
  due?: string
  onReveal: () => void
}
export function NextTicket({ card, t, due, onReveal }: Props) {
  const entry = findBrand(card.brand)
  const tint = entry?.color ?? brandColor(card.brand)
  const style = { '--ticket-tint': tint, ...paletteStyle(card.brand) } as CSSProperties
  return (
    <article className="giftticket" style={style} title={due} aria-label={`${card.brand} ${money(card.value)}`}>
      <div className="giftticket__body">
        <header className="giftticket__head">
          <BrandLogo brand={card.brand} size={34} />
          <div className="giftticket__id">
            <p className="giftticket__name">{card.brand}</p>
            <p className="giftticket__kick">{card.category}</p>
          </div>
        </header>
        <p className="giftticket__amount">{money(card.value)}</p>
        <div className="giftticket__foot">
          <span className="giftticket__due">{dueWord(card)}</span>
          <button type="button" className="giftticket__reveal" onClick={onReveal}>
            {t('ticket.openVoucher')} <ArrowIcon size={14} />
          </button>
        </div>
      </div>
      <div className="giftticket__art">
        <TicketArt brand={card.brand} category={card.category} />
      </div>
    </article>
  )
}
