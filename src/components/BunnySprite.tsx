import bunnyUrl from '../assets/bunny.png'

type BunnySpriteProps = {
  className?: string
  size?: number
  /** Dimmed grayscale outline layer */
  dimmed?: boolean
  alt?: string
}

/** Pixel bunny from src/assets/bunny.png — always crispEdges / pixelated. */
export function BunnySprite({
  className,
  size = 48,
  dimmed = false,
  alt = '',
}: BunnySpriteProps) {
  return (
    <img
      src={bunnyUrl}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      className={['bunny-sprite', dimmed ? 'bunny-sprite--dimmed' : '', className]
        .filter(Boolean)
        .join(' ')}
    />
  )
}
