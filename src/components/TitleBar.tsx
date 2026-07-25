import { COPY } from '../theme'
import { PixelHeart, PixelX } from './PixelIcons'

interface TitleBarProps {
  onClose: () => void
}

/** Retro OS title bar — pixel heart, title, pixel X. */
export function TitleBar({ onClose }: TitleBarProps) {
  return (
    <header className="title-bar">
      <div className="title-bar__left">
        <span className="pixel-heart-box" aria-hidden>
          <PixelHeart size={14} />
        </span>
        <h1 className="title-bar__title">{COPY.title}</h1>
      </div>
      <button
        type="button"
        className="pixel-close"
        onClick={onClose}
        aria-label="Close Kawatodo"
        title="close"
      >
        <PixelX size={12} />
      </button>
    </header>
  )
}
