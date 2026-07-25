/**
 * Crisp pixel-art SVG icons for Kawatodo (heart, mic, plus, flame, sparkle, X).
 * Bunny uses src/assets/bunny.png via BunnySprite — not drawn here.
 * Palette: pink #FCE9F1 · panel #FFFAFD · accent #B9AEE3 · border #A99FD4 · text #6E6498
 */

type IconProps = {
  className?: string
  size?: number
  title?: string
}

const C = {
  accent: '#B9AEE3',
  border: '#A99FD4',
  text: '#6E6498',
  pink: '#FCE9F1',
  pinkDeep: '#F5D4E4',
  panel: '#FFFAFD',
  white: '#FFFFFF',
  sparkle: '#E8E0A8',
} as const

const crisp = {
  shapeRendering: 'crispEdges' as const,
  imageRendering: 'pixelated' as const,
}

/** 16×16 purple heart (title bar / checkbox) */
export function PixelHeart({ className, size = 16, title }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      {...crisp}
    >
      {title && <title>{title}</title>}
      <rect x="3" y="2" width="4" height="2" fill={C.border} />
      <rect x="9" y="2" width="4" height="2" fill={C.border} />
      <rect x="2" y="4" width="2" height="4" fill={C.border} />
      <rect x="12" y="4" width="2" height="4" fill={C.border} />
      <rect x="4" y="8" width="2" height="2" fill={C.border} />
      <rect x="10" y="8" width="2" height="2" fill={C.border} />
      <rect x="6" y="10" width="2" height="2" fill={C.border} />
      <rect x="8" y="10" width="2" height="2" fill={C.border} />
      <rect x="7" y="12" width="2" height="2" fill={C.border} />
      <rect x="4" y="3" width="3" height="2" fill={C.accent} />
      <rect x="9" y="3" width="3" height="2" fill={C.accent} />
      <rect x="3" y="4" width="10" height="4" fill={C.accent} />
      <rect x="5" y="8" width="6" height="2" fill={C.accent} />
      <rect x="6" y="10" width="4" height="1" fill={C.panel} />
      <rect x="7" y="11" width="2" height="1" fill={C.panel} />
      <rect x="4" y="4" width="2" height="1" fill={C.white} />
    </svg>
  )
}

/** 16×16 microphone */
export function PixelMic({ className, size = 18, title }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      {...crisp}
    >
      {title && <title>{title}</title>}
      <rect x="6" y="1" width="4" height="8" fill={C.border} />
      <rect x="7" y="2" width="2" height="6" fill={C.panel} />
      <rect x="4" y="7" width="2" height="2" fill={C.accent} />
      <rect x="10" y="7" width="2" height="2" fill={C.accent} />
      <rect x="5" y="9" width="6" height="1" fill={C.border} />
      <rect x="7" y="10" width="2" height="3" fill={C.border} />
      <rect x="5" y="13" width="6" height="2" fill={C.accent} />
    </svg>
  )
}

/** 16×16 plus */
export function PixelPlus({ className, size = 18 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 16 16" aria-hidden {...crisp}>
      <rect x="7" y="2" width="2" height="12" fill={C.border} />
      <rect x="2" y="7" width="12" height="2" fill={C.border} />
      <rect x="7" y="3" width="2" height="2" fill={C.accent} />
      <rect x="3" y="7" width="2" height="2" fill={C.accent} />
    </svg>
  )
}

/** 12×14 flame */
export function PixelFlame({ className, size = 14 }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={Math.round(size * 1.15)}
      viewBox="0 0 12 14"
      aria-hidden
      {...crisp}
    >
      <rect x="5" y="0" width="2" height="2" fill={C.pinkDeep} />
      <rect x="4" y="2" width="4" height="2" fill={C.pinkDeep} />
      <rect x="3" y="4" width="6" height="2" fill={C.accent} />
      <rect x="2" y="6" width="8" height="4" fill={C.accent} />
      <rect x="3" y="10" width="6" height="2" fill={C.border} />
      <rect x="4" y="12" width="4" height="2" fill={C.border} />
      <rect x="5" y="5" width="2" height="4" fill={C.sparkle} />
      <rect x="4" y="7" width="4" height="2" fill={C.pink} />
    </svg>
  )
}

/** 8×8 sparkle diamond */
export function PixelSparkle({ className, size = 10 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 8 8" aria-hidden {...crisp}>
      <rect x="3" y="0" width="2" height="2" fill={C.accent} />
      <rect x="0" y="3" width="2" height="2" fill={C.accent} />
      <rect x="3" y="3" width="2" height="2" fill={C.sparkle} />
      <rect x="6" y="3" width="2" height="2" fill={C.accent} />
      <rect x="3" y="6" width="2" height="2" fill={C.accent} />
    </svg>
  )
}

/** 10×10 close X */
export function PixelX({ className, size = 12 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 10 10" aria-hidden {...crisp}>
      <rect x="1" y="1" width="2" height="2" fill={C.border} />
      <rect x="7" y="1" width="2" height="2" fill={C.border} />
      <rect x="3" y="3" width="2" height="2" fill={C.border} />
      <rect x="5" y="3" width="2" height="2" fill={C.border} />
      <rect x="3" y="5" width="2" height="2" fill={C.border} />
      <rect x="5" y="5" width="2" height="2" fill={C.border} />
      <rect x="1" y="7" width="2" height="2" fill={C.border} />
      <rect x="7" y="7" width="2" height="2" fill={C.border} />
    </svg>
  )
}

/** Record dot for live mic state */
export function PixelRecordDot({ className, size = 10 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 8 8" aria-hidden {...crisp}>
      <rect x="2" y="1" width="4" height="1" fill={C.border} />
      <rect x="1" y="2" width="6" height="4" fill={C.pinkDeep} />
      <rect x="2" y="3" width="4" height="2" fill={C.accent} />
      <rect x="2" y="6" width="4" height="1" fill={C.border} />
    </svg>
  )
}

/** Pixel chevron — points right when collapsed, flips down when open */
export function PixelChevron({
  className,
  size = 10,
  expanded = false,
}: IconProps & { expanded?: boolean }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 10 10"
      aria-hidden
      style={{
        transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
        transformOrigin: 'center',
        transition: 'transform 0.15s steps(2, end)',
      }}
      {...crisp}
    >
      <rect x="2" y="1" width="2" height="2" fill={C.border} />
      <rect x="4" y="3" width="2" height="2" fill={C.border} />
      <rect x="6" y="5" width="2" height="2" fill={C.accent} />
      <rect x="4" y="5" width="2" height="2" fill={C.border} />
      <rect x="2" y="7" width="2" height="2" fill={C.border} />
    </svg>
  )
}
