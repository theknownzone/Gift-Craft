import type { ActivityItem } from '../lib/activity'
import type { Translate } from '../lib/i18n'
import { money } from '../lib/cards'
import { CalendarIcon, CheckIcon, SparkIcon } from './Icons'

type Props = {
  items: ActivityItem[]
  t: Translate
}

function glyph(kind: ActivityItem['kind']) {
  if (kind === 'spend') return <SparkIcon size={14} />
  if (kind === 'expiring') return <CalendarIcon size={14} />
  return <CheckIcon size={14} />
}

export function ActivityFeed({ items, t }: Props) {
  const text = (item: ActivityItem) => {
    if (!item.brand) return item.title
    if (item.kind === 'added') return `${item.brand} ${t('activity.added')}`
    if (item.kind === 'spend' && item.amount !== undefined)
      return `${item.brand} · ${money(item.amount)} ${t('activity.spent')}`
    if (item.kind === 'expiring') {
      const days = item.days ?? 0
      return days === 0
        ? `${item.brand} ${t('activity.expiresToday')}`
        : `${item.brand} ${t('activity.expiresIn')} ${days} ${days === 1 ? t('countdown.day') : t('countdown.days')}`
    }
    return item.title
  }

  if (items.length === 0) {
    return <p className="activity__empty">{t('activity.empty')}</p>
  }
  return (
    <section className="activity" aria-labelledby="activity-title">
      <p className="label activity__title" id="activity-title">
        <span className="activity__pulse" aria-hidden="true" />
        {t('activity.title')}
      </p>
      <ol className="activity__list">
        {items.map((item) => (
          <li key={item.id} className={`activity__item activity__item--${item.kind}`}>
            <span className="activity__icon" aria-hidden="true">
              {glyph(item.kind)}
            </span>
            <span className="activity__text">{text(item)}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
