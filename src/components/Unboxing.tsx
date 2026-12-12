import { useCallback, useEffect, useRef, useState } from 'react'
import type { Translate } from '../lib/i18n'
import type { CratoExpression } from '../lib/crato'
import {
  INTRO_CARDS,
  INTRO_CUES,
  INTRO_DURATION,
  INTRO_HANDOFF,
  INTRO_STAGES,
} from '../lib/intro'
import type { IntroCue } from '../lib/intro'
import {
  cardLand,
  goldenSweep,
  ledStartup,
  logoReveal,
  mechanicalClose,
  paperSlide,
  scanBeam,
} from '../lib/feedback'
import { Crato, Crate } from './Crato'
import { coverFor } from './VoucherCover'

type Props = {
  onDone: () => void
  t: Translate
  reducedMotion?: boolean
}

/** One short original cue per beat. Nothing here loops. */
const CUES: Record<IntroCue, () => void> = {
  power: ledStartup,
  paper: paperSlide,
  scan: scanBeam,
  land: cardLand,
  close: mechanicalClose,
  sweep: goldenSweep,
  logo: logoReveal,
}

/** The face follows the shot, not a random timer. */
const MOODS: readonly { at: number; face: CratoExpression }[] = [
  { at: 0, face: 'sleeping' },
  { at: 1240, face: 'curious' },
  { at: 3000, face: 'excited' },
  { at: 4820, face: 'excited' },
  { at: 6400, face: 'saved' },
  { at: 6840, face: 'wink' },
  { at: 7120, face: 'love' },
]

const LEAVE_AT = INTRO_DURATION - 240

/**
 * Where the eyes point at each shot: up at the screenshot that is sliding in,
 * then over at the turning cards, then down into the crate as they land.
 */
const GAZE: readonly { x: number; y: number }[] = [
  { x: 0, y: 0 },
  { x: -0.55, y: -0.6 },
  { x: 0, y: -0.32 },
  { x: 0, y: 0.58 },
  { x: 0, y: 0.18 },
  { x: 0, y: 0 },
]

/**
 * The first-install film: an 8.6 s single shot in eight beats.
 *
 * 0.0  a mango crate sleeps in a midnight room, LED face dim
 * 1.2  a screenshot of two vouchers slides in with motion blur
 * 1.8  a scan beam crosses it and splits it into two cards
 * 2.8  the cards turn in perspective while the lids open
 * 4.8  each card arcs behind the front edge and lands on contact
 * 6.3  the lids shut, the LED smiles, winks, shows a heart, metal is swept
 * 7.5  the same crate becomes the mark under the wordmark
 *
 * The counter is a demonstration only: `INTRO_CARDS` is synthetic and this
 * component never reads or writes the wallet.
 */
export function Unboxing({ onDone, t, reducedMotion = false }: Props) {
  const [stage, setStage] = useState(() => (reducedMotion ? 5 : 0))
  const [count, setCount] = useState(() => (reducedMotion ? INTRO_CARDS.length : 0))
  const [face, setFace] = useState<CratoExpression>(() => (reducedMotion ? 'love' : 'sleeping'))
  const [leaving, setLeaving] = useState(false)
  const timers = useRef<number[]>([])
  const finished = useRef(false)

  const finish = useCallback(() => {
    if (finished.current) return
    finished.current = true
    setLeaving(true)
    timers.current.push(window.setTimeout(onDone, reducedMotion ? 200 : 280))
  }, [onDone, reducedMotion])

  useEffect(() => {
    const at = (delay: number, run: () => void) => {
      timers.current.push(window.setTimeout(run, delay))
    }

    if (reducedMotion) {
      at(1400, finish)
    } else {
      INTRO_STAGES.forEach((boundary, index) => {
        if (index === 0) return
        at(boundary, () => setStage(index))
      })
      MOODS.forEach((mood) => at(mood.at, () => setFace(mood.face)))
      INTRO_CARDS.forEach((card) => at(card.at, () => setCount((value) => Math.max(value, INTRO_CARDS.indexOf(card) + 1))))
      INTRO_CUES.forEach((shot) => at(shot.at, CUES[shot.cue]))
      at(LEAVE_AT, () => setLeaving(true))
      at(INTRO_HANDOFF, finish)
    }

    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer))
      timers.current = []
    }
  }, [finish, reducedMotion])

  useEffect(() => {
    document.documentElement.classList.add('is-reeling')
    return () => document.documentElement.classList.remove('is-reeling')
  }, [])

  return (
    <div
      className={`reel${reducedMotion ? ' is-still' : ''}${leaving ? ' is-leaving' : ''}`}
      data-stage={stage}
      role="dialog"
      aria-modal="true"
      aria-label="Card Crate introduction"
    >
      <span className="reel__grain" aria-hidden="true" />
      <span className="reel__glow reel__glow--violet" aria-hidden="true" />
      <span className="reel__glow reel__glow--amber" aria-hidden="true" />
      <span className="reel__dust" aria-hidden="true">
        {Array.from({ length: 14 }, (_, index) => (
          <span
            key={index}
            className="reel__mote"
            style={{
              left: `${8 + (index * 37) % 84}%`,
              top: `${12 + (index * 53) % 72}%`,
              animationDelay: `${(index % 7) * 380}ms`,
              animationDuration: `${6800 + (index % 5) * 900}ms`,
            }}
          />
        ))}
      </span>

      <button type="button" className="reel__skip" onClick={finish} aria-label={t('unbox.skip')} autoFocus>
        {t('unbox.skip')}
      </button>

      <div className="reel__scene">
        <div className="reel__shot" aria-hidden="true">
          <span className="reel__shot-bar">
            <span />
            <span />
            <span />
          </span>
          <span className="reel__shot-body">
            {INTRO_CARDS.map((card) => {
              const art = coverFor(card.brand, card.category)
              return (
                <span className="reel__slip" key={card.brand}>
                  <img src={art.src} alt="" width={390} height={220} />
                  <span className="reel__slip-code" />
                  <span className="reel__slip-code reel__slip-code--short" />
                </span>
              )
            })}
          </span>
        </div>
        <span className="reel__beam" aria-hidden="true" />

        <span className="reel__crateWrap">
          <span className="reel__bounce">
            <Crate
              className="reel__crate"
              size="lg"
              open={stage >= 2 && stage < 4}
              sweep={stage >= 4}
              plate="CARD CRATE"
              /* The cards land inside the crate, so the front wall hides them as
                 they drop: they enter through the opening, never through a side. */
              slot={
                <span className="reel__cards">
                  {INTRO_CARDS.map((card, index) => {
                    const art = coverFor(card.brand, card.category)
                    return (
                      <span className={`reel__card reel__card--${index}`} key={card.brand}>
                        <span className="reel__card-art">
                          <img src={art.src} alt="" width={390} height={220} />
                        </span>
                        <span className="reel__card-plate">
                          <span className="reel__card-brand">{card.brand}</span>
                          <span className="reel__card-amount">{card.amount}</span>
                        </span>
                      </span>
                    )
                  })}
                </span>
              }
              face={
                <Crato
                  expression={face}
                  chrome="bare"
                  decorative
                  size="lg"
                  label="Crato"
                  gaze={GAZE[stage]?.x ?? 0}
                  gazeY={GAZE[stage]?.y ?? 0}
                />
              }
            />
          </span>
          <span className={`reel__counter${stage >= 3 ? ' is-up' : ''}`} aria-hidden="true">
            <span className="reel__counter-num" key={count}>
              {count}
            </span>
            <span className="reel__counter-label">vouchers in the crate</span>
          </span>
        </span>
      </div>

      <div className="reel__lockup" aria-hidden={stage < 5}>
        <span className="reel__word">
          Card <span className="reel__word-em">Crate</span>
        </span>
        <span className="reel__tag">Every voucher. One safe place.</span>
      </div>
    </div>
  )
}
