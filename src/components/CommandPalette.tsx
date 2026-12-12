import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { GiftCard } from '../types'
import { daysUntil, money } from '../lib/cards'
import { CommandIcon, SearchIcon } from './Icons'

export type PaletteAction = {
  id: string
  label: string
  hint?: string
  run: () => void
}

type Props = {
  open: boolean
  cards: GiftCard[]
  actions: PaletteAction[]
  onClose: () => void
  onOpenCard: (id: string) => void
  onSearch: (query: string) => void
}

/** Ctrl/Cmd+K or "/" opens everything the app can do from the keyboard. */
export function CommandPalette({ open, cards, actions, onClose, onOpenCard, onSearch }: Props) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setCursor(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(timer)
  }, [open])

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matchedActions = actions.filter((action) => !needle || action.label.toLowerCase().includes(needle))
    const matchedCards = needle
      ? cards
          .filter((card) =>
            [card.brand, card.code, card.pin, ...(card.tags ?? [])].join(' ').toLowerCase().includes(needle),
          )
          .slice(0, 6)
      : cards
          .filter((card) => card.status === 'active')
          .sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry))
          .slice(0, 4)
    return { actions: matchedActions, cards: matchedCards }
  }, [actions, cards, query])

  const rows = [
    ...results.actions.map((action) => ({ kind: 'action' as const, action })),
    ...results.cards.map((card) => ({ kind: 'card' as const, card })),
  ]

  useEffect(() => setCursor(0), [query])

  if (!open) return null

  function choose(index: number) {
    const row = rows[index]
    if (!row) return
    if (row.kind === 'action') row.action.run()
    else onOpenCard(row.card.id)
    onClose()
  }

  return createPortal(
    <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette" onMouseDown={onClose}>
      <div className="palette__panel" onMouseDown={(event) => event.stopPropagation()}>
        <div className="palette__field">
          <SearchIcon size={18} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            placeholder="Search cards or run a command…"
            aria-label="Search cards or commands"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setCursor((value) => Math.min(rows.length - 1, value + 1))
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setCursor((value) => Math.max(0, value - 1))
              } else if (event.key === 'Enter') {
                event.preventDefault()
                const row = rows[cursor]
                if (row?.kind === 'card' && query.trim()) onSearch(query.trim())
                choose(cursor)
              } else if (event.key === 'Escape') {
                onClose()
              }
            }}
          />
          <span className="palette__kbd">esc</span>
        </div>

        <div className="palette__list" role="listbox" aria-label="Commands and cards">
          {results.actions.length > 0 && <p className="palette__group">Commands</p>}
          {results.actions.map((action, index) => (
            <button
              key={action.id}
              type="button"
              role="option"
              aria-selected={cursor === index}
              className={`palette__row ${cursor === index ? 'is-on' : ''}`}
              onMouseEnter={() => setCursor(index)}
              onClick={() => choose(index)}
            >
              <CommandIcon size={15} />
              <span className="palette__label">{action.label}</span>
              {action.hint && <span className="palette__hint">{action.hint}</span>}
            </button>
          ))}

          {results.cards.length > 0 && <p className="palette__group">Cards</p>}
          {results.cards.map((card, offset) => {
            const index = results.actions.length + offset
            return (
              <button
                key={card.id}
                type="button"
                role="option"
                aria-selected={cursor === index}
                className={`palette__row ${cursor === index ? 'is-on' : ''}`}
                onMouseEnter={() => setCursor(index)}
                onClick={() => choose(index)}
              >
                <span className="palette__dot" style={{ background: card.brand ? undefined : 'var(--accent)' }} />
                <span className="palette__label">{card.brand}</span>
                <span className="palette__hint">
                  {money(card.value)} · {daysUntil(card.expiry) < 0 ? 'expired' : `${daysUntil(card.expiry)}d`}
                </span>
              </button>
            )
          })}

          {rows.length === 0 && <p className="palette__empty">Nothing matches “{query}”.</p>}
        </div>
      </div>
    </div>,
    document.body,
  )
}
