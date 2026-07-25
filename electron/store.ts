/**
 * Local JSON persistence for Kawatodo.
 * Data lives in Electron's userData folder — survives restarts, no cloud.
 *
 * Tweak default values below if you want different starting stats.
 */
import { app } from 'electron'
import fs from 'fs'
import path from 'path'

export interface Task {
  id: string
  text: string
  completed: boolean
  createdAt: string // ISO
}

/** Soft record of a task checked off today (for the collapsible list). */
export interface CompletedTask {
  id: string
  text: string
  completedAt: string // ISO
}

export interface KawatodoStore {
  /** YYYY-MM-DD of the active day (local) */
  date: string
  /** Incomplete tasks still on the list (completed ones are removed from view) */
  tasks: Task[]
  /** Names of tasks completed today (clears on daily reset) */
  completedTasksToday: CompletedTask[]
  /** Tasks completed today (kept after they leave the list) */
  completedToday: number
  /** Tasks added today — denominator for the bunny meter */
  totalAddedToday: number
  /** Consecutive days completed at 100% */
  streak: number
  /** Lifetime bunnies / purple hearts earned */
  collection: number
  /** Whether today's 100% bunny was already awarded */
  todayBunnyAwarded: boolean
  /** Whether today's bonus sparkle bunny was already awarded */
  todayBonusAwarded: boolean
  /** Last date the streak was successfully completed (YYYY-MM-DD) */
  lastPerfectDate: string | null
  /** Launch Kawatodo when logging into macOS */
  openAtLogin: boolean
}

/** Local calendar date YYYY-MM-DD (not UTC). */
export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function emptyStore(date = todayKey()): KawatodoStore {
  return {
    date,
    tasks: [],
    completedTasksToday: [],
    completedToday: 0,
    totalAddedToday: 0,
    streak: 0,
    collection: 0,
    todayBunnyAwarded: false,
    todayBonusAwarded: false,
    lastPerfectDate: null,
    openAtLogin: true,
  }
}

function storePath(): string {
  return path.join(app.getPath('userData'), 'kawatodo-data.json')
}

/** Legacy data filename — migrate into kawatodo-data.json if present. */
function legacyStorePath(): string {
  return path.join(app.getPath('userData'), 'bun-bun-data.json')
}

/**
 * Perform a day rollover out of `store.date`.
 * - Clears tasks, completed-today list, bunny meter counters, all-done flags
 * - Keeps collection (bunnies already awarded on perfect days)
 * - Streak: keep if the day we left was perfect (`lastPerfectDate === store.date`); else 0
 */
export function forceDailyRollover(
  store: KawatodoStore,
  now = new Date(),
): KawatodoStore {
  const today = todayKey(now)
  const dayLeft = store.date

  let streak = store.streak
  if (store.lastPerfectDate !== dayLeft) {
    streak = 0
  }

  return {
    ...store,
    date: today,
    tasks: [],
    completedTasksToday: [],
    completedToday: 0,
    totalAddedToday: 0,
    streak,
    todayBunnyAwarded: false,
    todayBonusAwarded: false,
  }
}

/**
 * Roll over to a new local day if `store.date` is stale.
 * No-op when already on today's local date.
 */
export function applyDailyReset(
  store: KawatodoStore,
  now = new Date(),
): KawatodoStore {
  const today = todayKey(now)
  if (store.date === today) return store
  return forceDailyRollover(store, now)
}

/**
 * Single source of truth: completedToday === completedTasksToday.length.
 * If an older save had a higher counter but no saved names (pre-list feature),
 * backfill soft placeholders so the bunny meter doesn't drop and the list
 * length matches the count.
 */
export function syncCompletedFromList(store: KawatodoStore): KawatodoStore {
  const list = Array.isArray(store.completedTasksToday)
    ? store.completedTasksToday.filter(
        (t) => t && typeof t.text === 'string' && typeof t.id === 'string',
      )
    : []

  const claimed =
    typeof store.completedToday === 'number' && store.completedToday > list.length
      ? store.completedToday
      : list.length

  let completedTasksToday = list
  if (claimed > list.length) {
    const missing = claimed - list.length
    const fillers: CompletedTask[] = Array.from({ length: missing }, (_, i) => ({
      id: `legacy-${store.date}-${i}`,
      text: 'done earlier',
      completedAt: `${store.date}T00:00:00.000Z`,
    }))
    completedTasksToday = [...fillers, ...list]
  }

  return {
    ...store,
    completedTasksToday,
    completedToday: completedTasksToday.length,
  }
}

/** Normalize / migrate fields on a parsed store blob. */
export function normalizeStore(raw: Partial<KawatodoStore>): KawatodoStore {
  const base = emptyStore()
  const tasks = raw.tasks ?? []
  const done = tasks.filter((t) => t.completed)
  const open = tasks.filter((t) => !t.completed)

  let completedTasksToday = Array.isArray(raw.completedTasksToday)
    ? raw.completedTasksToday
    : done.map((t) => ({
        id: t.id,
        text: t.text,
        completedAt: t.createdAt,
      }))

  let completedToday =
    typeof raw.completedToday === 'number' ? raw.completedToday : done.length
  let totalAddedToday =
    typeof raw.totalAddedToday === 'number'
      ? raw.totalAddedToday
      : Math.max(tasks.length, completedToday)

  if (done.length > 0) {
    completedToday = Math.max(completedToday, done.length)
    totalAddedToday = Math.max(totalAddedToday, completedToday + open.length)
    // Merge any still-marked-completed tasks into the named list (by id)
    const known = new Set(completedTasksToday.map((t) => t.id))
    for (const t of done) {
      if (!known.has(t.id)) {
        completedTasksToday = [
          ...completedTasksToday,
          { id: t.id, text: t.text, completedAt: t.createdAt },
        ]
        known.add(t.id)
      }
    }
  }

  return syncCompletedFromList({
    ...base,
    ...raw,
    tasks: open,
    completedTasksToday,
    completedToday,
    totalAddedToday,
    openAtLogin:
      typeof raw.openAtLogin === 'boolean' ? raw.openAtLogin : true,
  })
}

export function readStoreFile(): KawatodoStore {
  const file = storePath()
  const legacy = legacyStorePath()
  try {
    let raw: string | null = null
    if (fs.existsSync(file)) {
      raw = fs.readFileSync(file, 'utf8')
    } else if (fs.existsSync(legacy)) {
      raw = fs.readFileSync(legacy, 'utf8')
    }

    if (!raw) {
      return emptyStore()
    }

    return normalizeStore(JSON.parse(raw) as Partial<KawatodoStore>)
  } catch {
    return emptyStore()
  }
}

export function loadStore(): KawatodoStore {
  const parsed = readStoreFile()
  const rolled = applyDailyReset(parsed)
  saveStore(rolled) // also migrates legacy → new filename
  return rolled
}

export function saveStore(data: KawatodoStore): void {
  const synced = syncCompletedFromList(data)
  const file = storePath()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(synced, null, 2), 'utf8')
}

/** Ms until the next local midnight (00:00). */
export function msUntilNextLocalMidnight(now = new Date()): number {
  const next = new Date(now)
  next.setHours(24, 0, 0, 0)
  return Math.max(0, next.getTime() - now.getTime())
}
