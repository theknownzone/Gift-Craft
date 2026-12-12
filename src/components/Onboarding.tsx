import { useState } from 'react'
import type { Category } from '../types'
import { DoodleScene } from './Doodles'
import { ArrowIcon } from './Icons'

type Props = {
  onDone: () => void
  onLoadDemo: () => void
}

const SLIDES = [
  {
    key: 'crate',
    art: 'Other' as Category,
    tone: 'pink' as const,
    eyebrow: 'Card Crate',
    title: 'Every code in one crate',
    body: 'Gift cards, coupons and vouchers with their balance, expiry and PIN — searchable in two taps, no account, nothing uploaded.',
  },
  {
    key: 'scan',
    art: 'Shopping' as Category,
    tone: 'teal' as const,
    eyebrow: 'Two taps in',
    title: 'Scan the screenshot',
    body: 'Share the voucher screenshot to the crate and the reader picks out the brand, code, PIN, amount and deadline for you to check.',
  },
  {
    key: 'deadline',
    art: 'Food' as Category,
    tone: 'yellow' as const,
    eyebrow: 'Never lose one',
    title: 'Sorted by what dies first',
    body: 'The soonest deadline is always on top with its days-left number huge on the card, and you get a nudge at 7, 3 and 1 days.',
  },
]

/** Three short screens, only for a vault that has never been opened. */
export function Onboarding({ onDone, onLoadDemo }: Props) {
  const [step, setStep] = useState(0)
  const slide = SLIDES[step]
  const last = step === SLIDES.length - 1

  return (
    <div className="intro" role="region" aria-label="Welcome to Card Crate">
      <div className="intro__panel">
        <button type="button" className="intro__skip" onClick={onDone} aria-label="Skip onboarding">
          Skip
        </button>

        <div className="intro__art" key={slide.key}>
          <span className="intro__blob" aria-hidden="true" />
          <span className="intro__icon">
            <DoodleScene category={slide.art} tone={slide.tone} />
          </span>
          <span className="intro__ticket intro__ticket--a" aria-hidden="true" />
          <span className="intro__ticket intro__ticket--b" aria-hidden="true" />
        </div>

        <p className="eyebrow">{slide.eyebrow}</p>
        <h1 className="intro__title">{slide.title}</h1>
        <p className="intro__body">{slide.body}</p>

        <div className="intro__dots" aria-label={`Step ${step + 1} of ${SLIDES.length}`}>
          {SLIDES.map((entry, index) => (
            <span key={entry.key} className={index === step ? 'is-on' : ''} />
          ))}
        </div>

        <div className="intro__actions">
          {step > 0 && (
            <button type="button" className="btn btn--quiet" onClick={() => setStep((value) => value - 1)}>
              Back
            </button>
          )}
          <button
            type="button"
            className="btn btn--primary btn--grow"
            onClick={() => (last ? onDone() : setStep((value) => value + 1))}
          >
            {last ? 'Start the crate' : 'Next'} <ArrowIcon size={16} />
          </button>
        </div>
        {last && (
          <button type="button" className="link intro__demo" onClick={onLoadDemo}>
            or look around with demo cards
          </button>
        )}
      </div>
    </div>
  )
}
