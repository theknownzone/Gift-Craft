import { useMemo, useState } from 'react'
import type { GiftCard } from '../types'
import { daysUntil, money } from '../lib/cards'
import { limitDecimals, parseAmount } from '../lib/money'
import { suggestForBill, weeklyPlan } from '../lib/planner'
import { CloseIcon, CopyIcon, SparkIcon } from './Icons'

type Props = {
  cards: GiftCard[]
  onClose: () => void
  onCopy: (card: GiftCard) => void
  onOpenCard: (id: string) => void
}

/**
 * The till helper: type the bill and it says which cards to hand over, in
 * order, plus the week ahead so nothing lapses quietly.
 */
export function SpendPlanner({ cards, onClose, onCopy, onOpenCard }: Props) {
  const [bill, setBill] = useState('')
  const amount = parseAmount(bill) ?? 0
  const plan = useMemo(() => suggestForBill(cards, amount), [cards, amount])
  const week = useMemo(() => weeklyPlan(cards), [cards])

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Spend planner" onMouseDown={onClose}>
      <div className="sheet__panel" onMouseDown={(event) => event.stopPropagation()}>
        <header className="sheet__head">
          <div>
            <p className="eyebrow">Spend planner</p>
            <h2 className="sheet__title">What should I use?</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close planner">
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="planner__bill">
          <label htmlFor="bill-amount" className="planner__label">
            Bill amount
          </label>
          <div className="planner__field">
            <span aria-hidden="true">₹</span>
            <input
              id="bill-amount"
              inputMode="numeric"
              value={bill}
              placeholder="1200"
              onChange={(event) => setBill(limitDecimals(event.target.value))}
            />
          </div>
        </div>

        {amount > 0 ? (
          <div className="planner__result" role="status">
            <p className="planner__verdict">
              {plan.picks.length === 0
                ? 'No live card can cover this.'
                : plan.short === 0
                  ? `Use ${plan.picks.length === 1 ? 'this one' : `these ${plan.picks.length}`}`
                  : `Covers ${money(plan.covered)} of ${money(plan.bill)}`}
            </p>
            {plan.picks.map((pick) => (
              <div className="planner__pick" key={pick.card.id}>
                <span className="planner__pickDays">
                  {Math.max(0, daysUntil(pick.card.expiry))}
                  <small>d</small>
                </span>
                <div className="planner__pickText">
                  <p className="planner__pickBrand">{pick.card.brand}</p>
                  <p className="planner__pickMeta">
                    use {money(pick.use)} of {money(pick.card.value)} · {pick.reason}
                  </p>
                </div>
                <button type="button" className="btn btn--small" onClick={() => onCopy(pick.card)}>
                  <CopyIcon size={14} /> Copy
                </button>
                <button type="button" className="btn btn--small btn--quiet" onClick={() => onOpenCard(pick.card.id)}>
                  Open
                </button>
              </div>
            ))}
            {plan.short > 0 && (
              <p className="planner__short">
                {money(plan.short)} still to pay by card or cash — a new gift card would close the gap.
              </p>
            )}
            {plan.picks.length > 1 && (
              <p className="planner__tip">
                <SparkIcon size={14} /> Ask the cashier to split the bill across two cards — most tills allow it.
              </p>
            )}
          </div>
        ) : (
          <p className="planner__empty">Type a bill to see which card to hand over first.</p>
        )}

        <div className="planner__week">
          <div className="panel__head">
            <h3 className="panel__title">This week</h3>
            <span className="panel__hint">
              {week.total > 0
                ? `${money(week.total)} lapses by ${week.lastDueLabel}`
                : 'Nothing lapses in the next 7 days'}
            </span>
          </div>
          <div className="plan-days">
            {week.days.map((day) => (
              <div className={`plan-day ${day.amount > 0 ? 'is-due' : ''}`} key={day.iso}>
                <span className="plan-day__weekday">{day.weekday}</span>
                <span className="plan-day__date">{day.label}</span>
                <span className="plan-day__amount">{day.amount > 0 ? money(day.amount) : '—'}</span>
                {day.cards.length > 0 && (
                  <span className="plan-day__cards">{day.cards.map((card) => card.brand).join(', ')}</span>
                )}
              </div>
            ))}
          </div>
          {week.beyond > 0 && (
            <p className="planner__tip">
              {money(week.beyond)} lapses after {week.lastDueLabel || 'this week'} — it stays off these rows so
              the total above matches the dates shown.
            </p>
          )}
          {week.overdue > 0 && (
            <p className="planner__overdue">
              {money(week.overdue)} already lapsed on {week.overdueCards.length}{' '}
              {week.overdueCards.length === 1 ? 'card' : 'cards'} — nothing to do but learn from it.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
