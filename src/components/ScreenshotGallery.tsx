import { useEffect, useMemo, useState } from 'react'
import type { GiftCard } from '../types'
import { money } from '../lib/cards'
import { shotsOf } from '../lib/shots'
import { BrandLogo } from './BrandLogo'
import { CloseIcon, PlusIcon, ZoomIcon } from './Icons'

type Props = {
  cards: GiftCard[]
  start?: string
  onClose: () => void
  onOpenCard: (card: GiftCard) => void
  onScan: () => void
}

/**
 * Every original screenshot kept with its cards. One screenshot can hold a
 * whole sheet of vouchers, so it is shown once with the cards it produced.
 */
export function ScreenshotGallery({ cards, start, onClose, onOpenCard, onScan }: Props) {
  const shots = useMemo(() => shotsOf(cards), [cards])
  const initial = Math.max(
    0,
    shots.findIndex((shot) => shot.cards.some((card) => card.id === start)),
  )
  const [index, setIndex] = useState(start ? initial : 0)
  const [zoomed, setZoomed] = useState(false)
  const shot = shots[index]

  useEffect(() => {
    if (index > shots.length - 1) setIndex(Math.max(0, shots.length - 1))
  }, [shots.length, index])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') setIndex((value) => Math.min(shots.length - 1, value + 1))
      if (event.key === 'ArrowLeft') setIndex((value) => Math.max(0, value - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, shots.length])

  return (
    <div className="shots" role="dialog" aria-modal="true" aria-labelledby="shots-title">
      <div className="shots__scrim" onClick={onClose} />
      <section className="shots__panel" onMouseDown={(event) => event.stopPropagation()}>
        <header className="shots__head">
          <div>
            <p className="eyebrow">Every picture, kept</p>
            <h2 className="shots__title" id="shots-title">
              Screenshots <span className="shots__count">{shots.length}</span>
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close screenshots">
            <CloseIcon size={20} />
          </button>
        </header>

        {shots.length === 0 ? (
          <div className="shots__empty">
            <p className="shots__emptyTitle">No screenshot has been kept yet.</p>
            <p className="shots__emptyBody">
              Scan one and the original stays here, next to the cards it made. Nothing leaves the device.
            </p>
            <button type="button" className="btn btn--primary" onClick={onScan}>
              <PlusIcon size={16} /> Scan a screenshot
            </button>
          </div>
        ) : (
          <div className="shots__body">
            <ol className="shots__rail" aria-label="Screenshots">
              {shots.map((entry, spot) => (
                <li key={entry.image.slice(-40) + spot}>
                  <button
                    type="button"
                    className={`shots__thumb ${spot === index ? 'is-on' : ''}`}
                    onClick={() => {
                      setIndex(spot)
                      setZoomed(false)
                    }}
                    aria-label={`Screenshot ${spot + 1}, ${entry.cards.length} card${entry.cards.length === 1 ? '' : 's'}`}
                    aria-current={spot === index ? 'true' : undefined}
                  >
                    <img src={entry.image} alt="" loading="lazy" />
                    <span className="shots__thumbCount">{entry.cards.length}</span>
                  </button>
                </li>
              ))}
            </ol>

            {shot && (
              <div className="shots__view">
                <div className={`shots__stage ${zoomed ? 'is-zoomed' : ''}`}>
                  <img
                    src={shot.image}
                    alt={`Source screenshot for ${shot.cards.map((card) => card.brand).join(', ')}`}
                    onClick={() => setZoomed((value) => !value)}
                  />
                  <button
                    type="button"
                    className="shots__zoom"
                    onClick={() => setZoomed((value) => !value)}
                    aria-pressed={zoomed}
                  >
                    <ZoomIcon size={15} /> {zoomed ? 'Fit' : 'Zoom'}
                  </button>
                </div>

                <div className="shots__side">
                  <p className="eyebrow">
                    {shot.cards.length} card{shot.cards.length === 1 ? '' : 's'} from this picture
                  </p>
                  <ul className="shots__cards">
                    {shot.cards.map((card) => (
                      <li key={card.id}>
                        <button type="button" className="shots__card" onClick={() => onOpenCard(card)}>
                          <BrandLogo brand={card.brand} size={30} />
                          <span className="shots__cardText">
                            <span className="shots__cardBrand">{card.brand}</span>
                            <span className="shots__cardMeta">
                              {money(card.value)} · {card.category}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>

                  {shots.length > 1 && (
                    <div className="shots__arrows">
                      <button
                        type="button"
                        className="btn btn--sm"
                        onClick={() => {
                          setIndex((value) => Math.max(0, value - 1))
                          setZoomed(false)
                        }}
                        disabled={index === 0}
                      >
                        ← Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn--sm"
                        onClick={() => {
                          setIndex((value) => Math.min(shots.length - 1, value + 1))
                          setZoomed(false)
                        }}
                        disabled={index >= shots.length - 1}
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
