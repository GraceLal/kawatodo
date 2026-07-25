/**
 * ═══════════════════════════════════════════
 *  Kawatodo — easy tweaks live here
 *  Colors, copy, affirmations, scoring rules
 * ═══════════════════════════════════════════
 */

/**
 * Flat pastel palette — cool baby pink + white base, purple accents only.
 * Window #FCE9F1 · panels #FFFAFD · accents #B9AEE3 · borders #A99FD4 · text #6E6498
 */
export const COLORS = {
  pink: '#FCE9F1',
  pinkDeep: '#F5D4E4',
  panel: '#FFFAFD',
  lilac: '#FFFAFD',
  lilacDeep: '#B9AEE3',
  mint: '#D4EDE3',
  mintDeep: '#B5D9C8',
  white: '#FFFFFF',
  cream: '#FCE9F1',
  purpleHeart: '#B9AEE3',
  purpleDeep: '#A99FD4',
  text: '#6E6498',
  textMuted: '#958BB8',
  border: '#A99FD4',
  borderDeep: '#A99FD4',
  shadow: 'rgba(110, 100, 152, 0.2)',
  sparkle: '#E8E0A8',
} as const

/** Window / title strings — no emojis; icons live in PixelIcons / bunny.png */
export const COPY = {
  title: 'Kawatodo',
  subtitle: "today's vibes",
  placeholder: 'add a cute little task…',
  emptyState: 'nothing here yet — speak or type something soft',
  micListening: 'listening…',
  micThinking: 'thinking…',
  micIdle: 'tap to speak',
  collectionPrefix: "You've collected",
  collectionSuffix: 'bunnies',
  streakSuffix: 'day streak',
  todayScoreLabel: 'Today',
  allDone: 'all done!! bonus bunny unlocked',
  completedTodayHeader: 'completed today',
  voiceHint: 'try: "buy oats and water the plants"',
} as const

export const AFFIRMATIONS = [
  'stay hydrated',
  "you're really cute no matter what",
  'one soft step at a time',
  'rest counts as progress',
  'drink water, little bunny',
  'you showed up — that matters',
  'gentle is still productive',
  'sparkle breaks allowed',
  'your pace is perfect',
  'be kind to your future self',
] as const

export const AFFIRMATION_INTERVAL_MS = 8000

export const SCORING = {
  perfectBonusBunnies: 1,
  baseBunnyOnPerfect: 1,
} as const

export const WIDGET = {
  width: 380,
  chromeHeight: 280,
  taskRowHeight: 48,
} as const
