import type { CSSProperties } from 'react'
import type { GiftCard } from '../types'
import type { BrandFolder } from '../lib/folders'
import type { Translate } from '../lib/i18n'
import { PeekDoodle, peekPose } from './PeekDoodles'
import { folderClock } from '../lib/folders'
import { BAND_META, CATEGORY_LIT, folderCategory } from '../lib/categories'
import { brandColor, daysUntil, money } from '../lib/cards'
import { BrandLogo, isWordmark } from './BrandLogo'
import { CardStock } from './CardStock'
import { CardTile } from './CardTile'
import { ArrowIcon } from './Icons'
import { COVER_H, COVER_W, coverFor } from './VoucherCover'

type Props = {
  folders: BrandFolder[]
  openKey: string | null
  onOpen: (key: string) => void
  onClose: () => void
  copiedId: string | null
  freshId: string | null
  onCardOpen: (id: string) => void
  onCardCopy: (card: GiftCard) => void
  onCardCopyPin: (card: GiftCard) => void
  /** Category currently filtered to, so an empty shelf names it. */
  emptyLabel?: string | null
  /** No vouchers at all: the empty state invites a first import, not a filter reset. */
  vaultEmpty?: boolean
  /** Back label inside a merchant folder. */
  backLabel?: string | null
  t: Translate
}

function isHot(folder: BrandFolder): boolean {
  return folder.liveCards > 0 && folder.soonest >= 0 && folder.soonest <= 7
}

/** "13 Dec" — a folder is 173px wide, so the year is not worth the room. */
function shortDate(iso: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  return at.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

/** The next voucher a cashier would reach for, in plain words. */
export function folderDetail(folder: BrandFolder, t: Translate): string {
  const usable = folder.cards
    .filter((card) => card.status === 'active' && card.value > 0 && daysUntil(card.expiry) >= 0)
    .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
  const next = usable[0]
  if (!next) return folder.liveCards > 0 ? t('folder.allGone') : ''
  return `${t('folder.next')} ${money(next.value)} · ${shortDate(next.expiry)}`
}

function countLabel(count: number, t: Translate, one: string, many: string): string {
  return count === 1 ? `1 ${t(one)}` : `${count} ${t(many)}`
}

/** "3 days left" / "आज खत्म" — the folder clock in the reader's language. */
function folderClockText(folder: BrandFolder, t: Translate): string {
  if (folder.liveCards === 0) return t('folder.allGone')
  if (folder.soonest < 0) return t('band.lapsed')
  if (folder.soonest === 0) return t('band.today')
  if (folder.soonest === 1) return t('band.tomorrow')
  return `${folder.soonest} ${t('band.days')}`
}

const META_BY_CAT = new Map(BAND_META.map((meta) => [meta.key, meta]))

/**
 * The shelf in one hop: merchant folders straight away, with the category
 * chosen from the heading or the Filters sheet. Each folder keeps its count on
 * the projecting tab, a category chip on the art and its balance on the solid
 * caption, so numbers never sit on the drawing.
 */
export function BrandFolders({
  folders,
  openKey,
  onOpen,
  onClose,
  copiedId,
  freshId,
  onCardOpen,
  onCardCopy,
  onCardCopyPin,
  emptyLabel,
  vaultEmpty = false,
  backLabel,
  t,
}: Props) {
  const open = openKey ? folders.find((folder) => folder.key === openKey) ?? null : null

  if (open) {
    const category = folderCategory(open)
    return (
      <section
        className="folder-open"
        aria-label={`${open.brand} folder`}
        data-cat={CATEGORY_LIT[category]}
      >
        <header className="folder-open__head">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            <ArrowIcon size={14} className="icon-flip" />
            {backLabel ?? t('shelf.allMerchants')}
          </button>
          <BrandLogo brand={open.brand} size={46} />
          <div className="folder-open__title">
            <h2 className="folder-open__name">{open.brand}</h2>
            <p className="folder-open__meta">
              {countLabel(open.count, t, 'shelf.voucherOne', 'shelf.voucherMany')} ·{' '}
              {money(open.balance)} {t('folder.usable')} · {folderClockText(open, t)}
            </p>
          </div>
        </header>
        <div className="belt">
          {[...open.cards]
            .sort((a, b) => {
              const rank = (card: GiftCard) =>
                card.status === 'archived'
                  ? 3
                  : card.status === 'used'
                    ? 2
                    : daysUntil(card.expiry) < 0 || card.value <= 0
                      ? 1
                      : 0
              return rank(a) - rank(b) || daysUntil(a.expiry) - daysUntil(b.expiry)
            })
            .map((card, index) => {
              const usable =
                card.status === 'active' && daysUntil(card.expiry) >= 0 && card.value > 0
              const useFirst = index === 0 && usable
              return (
                <CardTile
                  key={card.id}
                  card={card}
                  index={index}
                  copied={copiedId === card.id}
                  fresh={freshId === card.id}
                  useFirst={useFirst}
                  ticket
                  onOpen={() => onCardOpen(card.id)}
                  onCopy={() => onCardCopy(card)}
                  onCopyPin={() => onCardCopyPin(card)}
                  t={t}
                />
              )
            })}
        </div>
      </section>
    )
  }

  if (folders.length === 0) {
    const title = emptyLabel ?? (vaultEmpty ? t('shelf.emptyVault') : t('shelf.empty'))
    const body = vaultEmpty ? t('shelf.emptyVaultBody') : t('shelf.emptyBody')
    return (
      <section className="folders__empty" role="status" aria-label={title}>
        <span className="folders__emptyArt" aria-hidden="true">
          <PeekDoodle pose={0} />
        </span>
        <h2 className="folders__emptyTitle">{title}</h2>
        <p className="folders__emptyBody">{body}</p>
      </section>
    )
  }

  return (
    <section className="folder-grid" aria-label={emptyLabel ?? t('shelf.allMerchants')}>
      {folders.map((folder) => {
        const category = folderCategory(folder)
        const meta = META_BY_CAT.get(category)
        const art = coverFor(folder.brand, folder.cards[0]?.category ?? 'Other')
        const count = countLabel(folder.count, t, 'shelf.voucherOne', 'shelf.voucherMany')
        const detail = folderDetail(folder, t)
        return (
          <button
            key={folder.key}
            type="button"
            className="folder"
            data-cat={CATEGORY_LIT[category]}
            style={
              {
                '--brand': brandColor(folder.brand),
                '--tab': brandColor(folder.brand),
                '--band': meta?.accent ?? 'var(--orange)',
                '--band-ink': meta?.onAccent ?? 'var(--ink)',
              } as CSSProperties
            }
            onClick={() => onOpen(folder.key)}
            aria-label={`${folder.brand}, ${meta ? t(meta.labelKey) : t('band.other')}, ${count}, ${money(
              folder.balance,
            )} ${t('folder.usable')}. ${detail}`}
          >
            <span className="folder__tab" aria-hidden="true">
              <span className="folder__tab-chip">{count}</span>
            </span>
            <span className="folder__stack">
              <span className="folder__sheet">
                <span
                  className="folder__cover"
                  style={{ '--cover-tint': brandColor(folder.brand) } as CSSProperties}
                  aria-hidden="true"
                >
                  <img
                    className="folder__art"
                    src={art.src}
                    alt=""
                    width={COVER_W}
                    height={COVER_H}
                    loading="lazy"
                    decoding="async"
                  />
                  <CardStock tint={brandColor(folder.brand)} />
                  <span className="folder__badge">{meta ? t(meta.labelKey) : t('band.other')}</span>
                  <span
                    className={`folder__mark${isWordmark(folder.brand) ? ' folder__mark--word' : ''}`}
                  >
                    <BrandLogo brand={folder.brand} size={34} />
                  </span>
                  <span className="folder__peek">
                    <PeekDoodle pose={peekPose(folder.key)} />
                  </span>
                </span>
                <span className="folder__body">
                  <span className="folder__title">
                    <span className="folder__name">{folder.brand}</span>
                  </span>
                  <span className="folder__foot">
                    <span className="folder__balance">{money(folder.balance)}</span>
                    <span
                      className={`folder__clock${
                        folder.liveCards === 0 ? ' is-done' : isHot(folder) ? ' is-hot' : ''
                      }`}
                    >
                      {folderClock(folder)}
                    </span>
                  </span>
                  <span className="folder__meta">{detail}</span>
                </span>
              </span>
            </span>
          </button>
        )
      })}
    </section>
  )
}
