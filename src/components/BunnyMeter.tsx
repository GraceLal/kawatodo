import { COPY } from '../theme'
import { BunnySprite } from './BunnySprite'
import { PixelHeart, PixelSparkle } from './PixelIcons'

interface BunnyMeterProps {
  score: number
  completed: number
  total: number
  celebrating: boolean
  showBonus: boolean
}

/**
 * Bunny progress meter — asset fills bottom→top with completion %.
 * Dimmed base + full-color layer clipped via clip-path inset.
 */
export function BunnyMeter({
  score,
  completed,
  total,
  celebrating,
  showBonus,
}: BunnyMeterProps) {
  const fillPct = Math.min(100, Math.round(score * 100))

  return (
    <section
      className={`bunny-meter pixel-panel ${celebrating ? 'bunny-meter--celebrate' : ''}`}
      aria-label={`Today's progress ${score.toFixed(2)}`}
    >
      <div className="bunny-meter__visual">
        <div className="bunny-silhouette" aria-hidden>
          <span className="bunny-face bunny-face--outline">
            <BunnySprite size={56} dimmed />
          </span>
          <span
            className="bunny-face bunny-face--fill"
            style={{ clipPath: `inset(${100 - fillPct}% 0 0 0)` }}
          >
            <BunnySprite size={56} />
          </span>
          {showBonus && (
            <span className="bonus-bunny" title="bonus bunny">
              <PixelSparkle size={12} />
              <BunnySprite size={18} />
            </span>
          )}
        </div>
        <div
          className="bunny-meter__bar"
          role="progressbar"
          aria-valuenow={fillPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="bunny-meter__fill" style={{ width: `${fillPct}%` }} />
          <div className="bunny-meter__sparkles" aria-hidden>
            <PixelSparkle size={8} />
            <PixelHeart size={10} />
            <PixelSparkle size={8} />
          </div>
        </div>
      </div>
      <p className="bunny-meter__score">
        <span className="bunny-meter__label">{COPY.todayScoreLabel}:</span>{' '}
        {score.toFixed(2)}
        <BunnySprite className="bunny-meter__token" size={16} />
        {total > 0 && (
          <span className="bunny-meter__count">
            ({completed}/{total})
          </span>
        )}
      </p>
      {celebrating && <p className="bunny-meter__done">{COPY.allDone}</p>}
    </section>
  )
}
