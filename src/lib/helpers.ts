/**
 * Parse spoken (or typed-bulk) text into one or more task strings.
 *
 * Splits on common list cues: "and", "then", commas, "also", newlines.
 * Keeps short phrases intact so "buy milk and eggs" → two tasks.
 */
export function parseSpeechToTasks(raw: string): string[] {
  const cleaned = raw
    .trim()
    .replace(/^i (need to|want to|have to|gotta|should)\s+/i, '')
    .replace(/^(remind me to|add|todo|to do)\s+/i, '')
    .replace(/\.$/, '')

  if (!cleaned) return []

  const parts = cleaned
    .split(/\s*(?:,|\band\b|\bthen\b|\balso\b|\n|;)\s*/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))

  // If splitting produced nothing useful, keep the whole phrase.
  return parts.length > 0 ? parts : [cleaned.charAt(0).toUpperCase() + cleaned.slice(1)]
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function dailyScore(completed: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((completed / total) * 100) / 100
}

/** Soft chime via Web Audio — no asset files needed. */
export function playSoftChime() {
  try {
    const ctx = new AudioContext()
    const now = ctx.currentTime

    const notes = [523.25, 659.25, 783.99] // C5 E5 G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02 + i * 0.06)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35 + i * 0.08)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.06)
      osc.stop(now + 0.45 + i * 0.08)
    })

    setTimeout(() => ctx.close(), 800)
  } catch {
    // Audio optional — ignore if blocked
  }
}

/** Celebratory arpeggio for 100% day */
export function playCelebrateChime() {
  try {
    const ctx = new AudioContext()
    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.1, now + 0.02 + i * 0.09)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5 + i * 0.09)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.09)
      osc.stop(now + 0.6 + i * 0.09)
    })
    setTimeout(() => ctx.close(), 1200)
  } catch {
    // ignore
  }
}
