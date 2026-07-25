import { COPY } from '../theme'
import { BunnySprite } from './BunnySprite'
import { PixelFlame } from './PixelIcons'

interface StatsFooterProps {
  streak: number
  collection: number
}

export function StatsFooter({ streak, collection }: StatsFooterProps) {
  return (
    <footer className="stats-footer">
      <span className="stats-footer__streak" title="Perfect-day streak">
        <PixelFlame size={14} />
        <span>
          {streak} {COPY.streakSuffix}
        </span>
      </span>
      <span className="stats-footer__collection">
        <BunnySprite size={16} />
        <span>
          {COPY.collectionPrefix} {collection} {COPY.collectionSuffix}
        </span>
      </span>
    </footer>
  )
}
