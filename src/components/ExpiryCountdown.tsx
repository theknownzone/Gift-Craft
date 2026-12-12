import { useEffect, useState } from 'react'
import type { GiftCard, Language } from '../types'
import { money, urgencyOf } from '../lib/cards'
import type { Translate } from '../lib/i18n'
import { BrandLogo } from './BrandLogo'
import { ArrowIcon, CalendarIcon, CopyIcon, FlameIcon } from './Icons'

type Props = {
  card: GiftCard
  onOpen: () => void
  onCopy: () => void
  onShow: () => void
  t: Translate
  lang: Language
}

const localeOf = (lang: Language) => (lang === 'hi' ? 'hi-IN' : 'en-IN')

const shortDate = (iso: string, lang: Language) =>
  new Intl.DateTimeFormat(localeOf(lang), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${iso}T00:00:00`))

export function ExpiryCountdown({ card, onOpen, onCopy, t, lang }: Props) {
  const [now, setNow] = useState(() => Date.now())
  const urgency = urgencyOf(card)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [card.expiry])

  const endsAt = new Date(`${card.expiry}T23:59:59`).getTime()
  const left = Math.max(0, endsAt - now)
  const days = Math.floor(left / 86_400_000)
  const hours = Math.floor(left / 3_600_000) % 24
  const minutes = Math.floor(left / 60_000) % 60
  const seconds = Math.floor(left / 1000) % 60

  const units = [
    { label: days === 1 ? t('countdown.day') : t('countdown.days'), value: `${days}`.padStart(2, '0') },
    { label: hours === 1 ? t('countdown.hour') : t('countdown.hours'), value: `${hours}`.padStart(2, '0') },
    { label: minutes === 1 ? t('countdown.minute') : t('countdown.minutes'), value: `${minutes}`.padStart(2, '0') },
    { label: seconds === 1 ? t('countdown.second') : t('countdown.seconds'), value: `${seconds}`.padStart(2, '0') },
  ]

  // The bar reads like a boarding pass: how much of a 90-day window is left.
  const share = Math.max(0, Math.min(100, Math.round((left / (90 * 86_400_000)) * 100)))

  return (
    <section className="countdown" aria-labelledby="countdown-title">
      <p className="countdown__eyebrow">
        <FlameIcon size={13} />
        {t('countdown.spendNext')}
        <span aria-hidden="true"> · </span>
        {t('countdown.nearest')}
      </p>

      <div className="countdown__ident">
        <BrandLogo brand={card.brand} size={40} />
        <div className="countdown__identText">
          <h2 className="countdown__title" id="countdown-title">
            {card.brand}
          </h2>
          <p className="countdown__amount">{money(card.value)}</p>
        </div>
      </div>

      <div
        className="countdown__clock"
        role="timer"
        aria-label={`${card.brand} ${t('countdown.expiresIn')} ${days} ${days === 1 ? t('countdown.day') : t('countdown.days')}`}
      >
        {units.map((unit) => (
          <div className="countdown__unit" key={unit.label}>
            <span className="countdown__value">{unit.value}</span>
            <span className="countdown__label">{unit.label}</span>
          </div>
        ))}
      </div>

      <p className="countdown__note">
        <CalendarIcon size={13} />
        {t('countdown.expires')} {shortDate(card.expiry, lang)}
        {urgency === 'expired' ? ` · ${t('countdown.expiredOn')}` : ''}
        <span aria-hidden="true"> · </span>
        {card.category}
      </p>

      <div className="countdown__actions">
        <button type="button" className="btn btn--soft" onClick={onCopy}>
          <CopyIcon size={16} /> {t('countdown.copyCode')}
        </button>
      </div>

      <button type="button" className="btn btn--paper countdown__open" onClick={onOpen}>
        {t('countdown.open')}
        <ArrowIcon size={14} />
      </button>

      <div className="countdown__bar">
        <span className="countdown__track">
          <span className="countdown__fill" style={{ width: `${Math.max(2, share)}%` }}>
            <span className="sr-only">
              {share}% {t('countdown.windowLeftAria')}
            </span>
          </span>
        </span>
        <span className="countdown__bar-note">
          {share}% {t('countdown.windowLeft')}
        </span>
      </div>
    </section>
  )
}
