import type { Category, SortKey, View } from '../types'
import type { Band } from '../lib/categories'
import type { Translate } from '../lib/i18n'
import { CloseIcon } from './Icons'

const VIEWS: View[] = ['all', 'soon', 'expired', 'used', 'archived']
const SORTS: SortKey[] = ['expiry', 'recent', 'value', 'brand']

type Props = {
  category: Category | 'all'
  view: View
  sort: SortKey
  bands: Band[]
  resultCount: number
  onCategory: (category: Category | 'all') => void
  onView: (view: View) => void
  onSort: (sort: SortKey) => void
  onClear: () => void
  onClose: () => void
  t: Translate
}

/**
 * The one place the shelf asks questions: which category, which status, which
 * order. It opens as a bottom sheet from the Filters button beside search, so
 * the shelf itself stays folders and money.
 */
export function FiltersSheet({
  category,
  view,
  sort,
  bands,
  resultCount,
  onCategory,
  onView,
  onSort,
  onClear,
  onClose,
  t,
}: Props) {
  return (
    <div className="sheet-wrap">
      <button
        type="button"
        className="sheet-wrap__scrim"
        aria-label={t('close.filters')}
        onClick={onClose}
      />
      <div className="filter-sheet" role="dialog" aria-modal="true" aria-label={t('filters.title')}>
        <header className="sheet__head">
          <h2 className="sheet__title">{t('filters.title')}</h2>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            <CloseIcon size={15} />
            {t('close.filters')}
          </button>
        </header>

        <div className="sheet__body">
          <section className="sheet__group">
            <p className="sheet__label" id="filters-category">
              {t('filters.category')}
            </p>
            <div className="filterSheet__chips" role="group" aria-labelledby="filters-category">
              <button
                type="button"
                className={`chip chip--ghost${category === 'all' ? ' is-on' : ''}`}
                aria-pressed={category === 'all'}
                onClick={() => onCategory('all')}
              >
                {t('shelf.allBands')}
              </button>
              {bands.map((band) => (
                <button
                  key={band.key}
                  type="button"
                  className={`chip chip--ghost${category === band.key ? ' is-on' : ''}`}
                  aria-pressed={category === band.key}
                  onClick={() => onCategory(band.key)}
                >
                  <span className="chip__dot" style={{ background: band.accent }} aria-hidden="true" />
                  {t(band.labelKey)}
                </button>
              ))}
            </div>
          </section>

          <section className="sheet__group">
            <p className="sheet__label" id="filters-status">
              {t('shelf.statusGroup')}
            </p>
            <div className="filterSheet__chips" role="group" aria-labelledby="filters-status">
              {VIEWS.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className={`chip chip--ghost${view === entry ? ' is-on' : ''}`}
                  aria-pressed={view === entry}
                  onClick={() => onView(entry)}
                >
                  {t(`shelf.status.${entry}`)}
                </button>
              ))}
            </div>
          </section>

          <section className="sheet__group">
            <p className="sheet__label" id="filters-sort">
              {t('filters.sort')}
            </p>
            <div className="filterSheet__chips" role="group" aria-labelledby="filters-sort">
              {SORTS.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className={`chip chip--ghost${sort === entry ? ' is-on' : ''}`}
                  aria-pressed={sort === entry}
                  onClick={() => onSort(entry)}
                >
                  {t(`sort.${entry}`)}
                </button>
              ))}
            </div>
          </section>
        </div>

        <footer className="sheet__foot">
          <button type="button" className="btn" onClick={onClear}>
            {t('filters.reset')}
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            {`${t('filters.show')} ${resultCount}`}
          </button>
        </footer>
      </div>
    </div>
  )
}
