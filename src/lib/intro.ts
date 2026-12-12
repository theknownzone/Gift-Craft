import type { Category } from '../types'

/**
 * The first-install film is one 8.6 s shot, not a slideshow: the crate wakes,
 * a screenshot is scanned into two cards, the cards fly home behind the front
 * edge, the lids shut, and the same crate becomes the mark. Every number here
 * is the single source of truth for the component's stage clock and for the
 * sound cues, so the tests can check the order without a browser.
 */
export const INTRO_DURATION = 8600

/**
 * 0 sleeping crate · 1 screenshot scan · 2 cards turn, crate opens ·
 * 3 cards land · 4 lids close and the LED smiles · 5 crate becomes the logo.
 */
export const INTRO_STAGES = [0, 1200, 2800, 4800, 6300, 7500] as const

/** The wordmark hands over to onboarding or Home here, before the film ends. */
export const INTRO_HANDOFF = 8450

export type IntroCue = 'power' | 'paper' | 'scan' | 'land' | 'close' | 'sweep' | 'logo'

export type IntroCueShot = { at: number; cue: IntroCue }

export const INTRO_CUES: readonly IntroCueShot[] = [
  { at: 240, cue: 'power' },
  { at: 1220, cue: 'paper' },
  { at: 1780, cue: 'scan' },
  { at: 5060, cue: 'land' },
  { at: 5680, cue: 'land' },
  { at: 6320, cue: 'close' },
  { at: 7160, cue: 'sweep' },
  { at: 7620, cue: 'logo' },
]

export type IntroCard = {
  brand: string
  category: Category
  amount: string
  code: string
  /** When this card touches the crate, so the demo counter lands on contact. */
  at: number
}

/** Synthetic cards: no saved voucher is ever shown in the film. */
export const INTRO_CARDS: readonly IntroCard[] = [
  { brand: 'Nykaa', category: 'Beauty', amount: '₹750', code: 'NYKA 7H2M', at: 5060 },
  { brand: 'MakeMyTrip', category: 'Travel', amount: '₹3,750', code: 'MMTP 2K9D', at: 5680 },
]

/** The demo counter reads 0, 1, 2 on contact. It never touches wallet data. */
export function introCountAt(elapsed: number): number {
  return INTRO_CARDS.filter((card) => elapsed >= card.at).length
}

/** Which shot is on screen at `elapsed` ms. Clamped at both ends. */
export function stageAt(elapsed: number): number {
  let stage = 0
  for (let index = 0; index < INTRO_STAGES.length; index += 1) {
    if (elapsed >= INTRO_STAGES[index]) stage = index
  }
  return stage
}
