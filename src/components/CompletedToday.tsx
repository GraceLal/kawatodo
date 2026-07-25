import type { CompletedTask } from '../types'
import { COPY } from '../theme'
import { PixelChevron, PixelHeart } from './PixelIcons'

interface CompletedTodayProps {
  items: CompletedTask[]
  expanded: boolean
  onToggle: () => void
}

export function CompletedToday({ items, expanded, onToggle }: CompletedTodayProps) {
  const count = items.length

  return (
    <section className="completed-today pixel-panel">
      <button
        type="button"
        className="completed-today__header"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <PixelChevron size={10} expanded={expanded} />
        <span className="completed-today__label">
          ✓ {COPY.completedTodayHeader} ({count})
        </span>
      </button>

      {expanded && (
        <ul className="completed-today__list">
          {count === 0 ? (
            <li className="completed-today__empty">nothing checked off yet</li>
          ) : (
            items.map((item) => (
              <li key={item.id} className="completed-today__item">
                <PixelHeart size={10} />
                <span>{item.text}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </section>
  )
}
