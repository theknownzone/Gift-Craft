import { useMemo, useState } from 'react'
import type { GiftCard, Language } from '../types'
import { money } from '../lib/cards'
import type { Translate } from '../lib/i18n'
import { weekAhead } from '../lib/week'
import { BrandLogo } from './BrandLogo'

type Props = {
  cards: GiftCard[]
  t: Translate
  lang: Language
  /** A tap on a day that is already selected opens its first voucher. */
  onOpenDay?: (iso: string, cardId?: string) => void
}

const DAY_LETTERS: Record<Language, string[]> = {
  en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  hi: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'],
}

/** 0–6 is one day of the week, 7 is the whole week. */
const WHOLE = 7

/**
 * The week ahead as a compact boarding pass: the money running out written
 * large, one line saying how many cards and which one goes next, a thin
 * read-only meter of the week's share of the usable balance, then seven dated
 * ticks. The ticks are the only control: choosing one lists every voucher that
 * expires that day, and tapping it again comes back to the week.
 */
export function WeekStrip({ cards, t, lang, onOpenDay }: Props) {
  const week = useMemo(() => weekAhead(cards), [cards])
  const [pos, setPos] = useState(WHOLE)

  if (cards.length === 0) return null

  const day = pos < WHOLE ? week.days[pos] : null
  const dueCount = day ? day.cards.length : week.due
  const bigValue = day ? day.value : week.dueBalance
  /* The meter is the week's share of what is still spendable, never a control:
     ₹3,000 of ₹15,400 reads 19.48%, and an empty wallet reads 0.00%. */
  const sharePct = Math.round(week.share * 10_000) / 100
  const shareText = `${sharePct.toFixed(2)}%`

  const longDate = (key: string) =>
    new Date(`${key}T00:00:00`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    })
  const shortDate = (key: string) =>
    new Date(`${key}T00:00:00`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
    })

  const nextDue = week.days.find((entry) => entry.cards.length > 0)
  const caption = day
    ? `${longDate(day.key)}${day.today ? ` · ${t('week.today')}` : ''}`
    : `${t('week.remaining')} ${money(week.usableBalance)}`
  const countText = `${dueCount} ${dueCount === 1 ? t('home.liveCard') : t('home.liveCards')}`
  const nextText = day
    ? `${money(day.value)} ${t('week.combined')}`
    : nextDue
      ? `${t('week.next')} ${shortDate(nextDue.key)} · ${nextDue.cards[0].brand}`
      : t('week.nothingDue')
  const meterLabel = `${t('week.title')}: ${shareText} ${t('week.ofUsable')} ${money(
    week.usableBalance,
  )}, ${money(week.dueBalance)} ${t('week.runsOut')}`

  const choose = (next: number) => setPos(next)

  return (
    <aside className="week" aria-label={t('week.title')}>
      <div className="week__top">
        <p className="week__big">{money(bigValue)}</p>
        <p className="week__caption">{caption}</p>
        <span className="week__metaPct" aria-hidden="true">
          {shareText}
        </span>
      </div>

      <div className="week__meter" role="img" aria-label={meterLabel}>
        <span className="week__meterFill" style={{ width: `${sharePct}%` }} aria-hidden="true" />
      </div>

      <p className="week__meta">
        <span className="week__metaCount">{countText}</span>
        <span className="week__metaNext">{nextText}</span>
      </p>

      <ol className="week__ticks">
        {week.days.map((entry, index) => {
          const due = entry.cards.length > 0
          return (
            <li key={entry.key}>
              <button
                type="button"
                className={`week__tick${entry.today ? ' week__tick--today' : ''}${
                  due ? ' week__tick--due' : ''
                }${pos === index ? ' is-on' : ''}`}
                aria-pressed={pos === index}
                aria-label={
                  due
                    ? `${longDate(entry.key)}: ${entry.cards.length} ${t('week.expiring')}, ${money(entry.value)}`
                    : `${longDate(entry.key)}: ${t('week.free')}`
                }
                onClick={() => {
                  if (pos === index) {
                    /* A second tap on the chosen day returns to the week. */
                    choose(WHOLE)
                    return
                  }
                  choose(index)
                }}
              >
                <span className="week__letter" aria-hidden="true">
                  {DAY_LETTERS[lang][entry.weekday]}
                </span>
                <span className="week__date" aria-hidden="true">
                  {entry.date}
                </span>
                <span className="week__due" aria-hidden="true">
                  {due ? entry.cards.length : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {day && day.cards.length > 0 && (
        <section className="week__list" aria-label={`${longDate(day.key)} — ${t('week.allDue')}`}>
          <header className="week__listHead">
            <p className="week__listDate">{longDate(day.key)}</p>
            <p className="week__listCount">
              {day.cards.length} {day.cards.length === 1 ? t('week.voucherOne') : t('week.vouchers')}
            </p>
            <p className="week__listTotal">{money(day.value)}</p>
            <p className="week__listTotalLabel">{t('week.combined')}</p>
          </header>
          <ul className="week__rows">
            {day.cards.map((card) => (
              <li key={card.id}>
                <button
                  type="button"
                  className="week__row"
                  onClick={() => onOpenDay?.(day.key, card.id)}
                >
                  <span className="week__rowLogo" aria-hidden="true">
                    <BrandLogo brand={card.brand} size={22} />
                  </span>
                  <span className="week__rowBody">
                    <span className="week__rowBrand">{card.brand}</span>
                    <span className="week__rowMeta">{card.category}</span>
                  </span>
                  <span className="week__rowValue">{money(card.value)}</span>
                  <span className="week__rowGo" aria-hidden="true">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="week__listHint">{t('week.tapRow')}</p>
        </section>
      )}
    </aside>
  )
}
