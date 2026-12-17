import type { VaultHealth } from '../lib/health'
import { money } from '../lib/cards'
import type { Translate } from '../lib/i18n'

type Props = {
  health: VaultHealth
  loading: boolean
  onReview: () => void
  t: Translate
}

const RADIUS = 26
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** The vault's health score: one dial, one sentence, one way to fix it. */
export function VaultHealthStrip({ health, loading, onReview, t }: Props) {
  const filled = CIRCUMFERENCE * (health.score / 100)
  const label = health.liveCards === 0 ? t('health.empty') : t(`health.${health.tone === "good" ? "great" : health.tone}`)
  const note =
    health.liveCards === 0
      ? t('health.noteEmpty')
      : health.atRiskCards > 0
        ? `${t('health.moneyOn')} ${health.atRiskCards} ${health.atRiskCards === 1 ? t('home.liveCard') : t('home.liveCards')} ${t('health.noteRisk')}`
        : health.lostCards > 0
          ? t('health.noteLost')
          : t('health.noteCalm')

  return (
    <section className={`health health--${health.tone}`} aria-label={t('health.title')}>
      <div
        className="health__dial"
        role="img"
        aria-label={loading ? t('health.loadingAria') : `${t('health.scoreAria')}: ${health.score}`}
      >
        <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <circle className="health__track" cx="32" cy="32" r={RADIUS} />
          <circle
            className="health__arc"
            cx="32"
            cy="32"
            r={RADIUS}
            strokeDasharray={`${filled} ${CIRCUMFERENCE - filled}`}
          />
        </svg>
        <span className="health__score">{loading ? '—' : health.score}</span>
      </div>

      <div className="health__copy">
        <p className="health__label">
          {t('health.title')}
          <span className="health__badge">{loading ? t('health.loading') : label}</span>
        </p>
        <p className="health__note">{note}</p>
      </div>

      <div className="health__figures">
        <p className="health__figure">
          <span className="health__figure-num">{money(health.atRisk)}</span>
          <span className="health__figure-label">{t('health.atRisk7')}</span>
        </p>
        <p className="health__figure">
          <span className="health__figure-num">{money(health.lost)}</span>
          <span className="health__figure-label">{t('health.lapsed')}</span>
        </p>
      </div>

      <button
        type="button"
        className="btn btn--ghost btn--sm health__cta"
        onClick={onReview}
        disabled={loading || health.atRiskCards === 0}
      >
        {t('health.review')}{' '}
        {health.atRiskCards === 0
          ? t('health.soonCards')
          : `${health.atRiskCards} ${t('health.atRiskSuffix')}`}
      </button>
    </section>
  )
}
