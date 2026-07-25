import { useCallback, useEffect, useRef, useState } from 'react'
import { v4 as uuid } from 'uuid'
import type { CompletedTask, KawatodoStore, Task } from './types'
import { Affirmation } from './components/Affirmation'
import { BunnyMeter } from './components/BunnyMeter'
import { CompletedToday } from './components/CompletedToday'
import { StatsFooter } from './components/StatsFooter'
import { TaskInput } from './components/TaskInput'
import { TaskList } from './components/TaskList'
import { TitleBar } from './components/TitleBar'
import { PixelHeart, PixelSparkle } from './components/PixelIcons'
import { useVoiceTasks } from './hooks/useVoiceTasks'
import {
  dailyScore,
  parseSpeechToTasks,
  playCelebrateChime,
  playSoftChime,
  todayKey,
} from './lib/helpers'
import { SCORING, WIDGET } from './theme'
import './App.css'

const COMPLETE_EXIT_MS = 300

const emptyStore = (): KawatodoStore => ({
  date: todayKey(),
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
})

function hydrateStore(data: Partial<KawatodoStore>): KawatodoStore {
  const list = Array.isArray(data.completedTasksToday)
    ? data.completedTasksToday
    : []
  const claimed =
    typeof data.completedToday === 'number' && data.completedToday > list.length
      ? data.completedToday
      : list.length

  let completedTasksToday = list
  if (claimed > list.length) {
    const missing = claimed - list.length
    const date = data.date ?? todayKey()
    completedTasksToday = [
      ...Array.from({ length: missing }, (_, i) => ({
        id: `legacy-${date}-${i}`,
        text: 'done earlier',
        completedAt: `${date}T00:00:00.000Z`,
      })),
      ...list,
    ]
  }

  return {
    ...emptyStore(),
    ...data,
    completedTasksToday,
    completedToday: completedTasksToday.length,
    totalAddedToday: data.totalAddedToday ?? data.tasks?.length ?? 0,
    tasks: (data.tasks ?? []).filter((t) => !t.completed),
  }
}

export default function App() {
  const [store, setStore] = useState<KawatodoStore>(emptyStore)
  const [ready, setReady] = useState(false)
  const [exitingId, setExitingId] = useState<string | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const [completedOpen, setCompletedOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const storeRef = useRef(store)
  storeRef.current = store
  /** Guards against double-commit (animationend + timeout fallback). */
  const pendingCompleteRef = useRef<string | null>(null)
  const completeTimerRef = useRef<number | null>(null)
  /** Skip one persist after main-process rollover pushes state. */
  const skipPersistRef = useRef(false)

  const applyExternalStore = useCallback((data: KawatodoStore) => {
    const next = hydrateStore(data)
    skipPersistRef.current = true
    storeRef.current = next
    setStore(next)
    setExitingId(null)
    setCelebrating(false)
    pendingCompleteRef.current = null
    if (completeTimerRef.current != null) {
      window.clearTimeout(completeTimerRef.current)
      completeTimerRef.current = null
    }
  }, [])

  // Load from disk on mount
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await window.kawatodo.getStore()
        if (!cancelled) {
          applyExternalStore(data)
          setReady(true)
        }
      } catch {
        if (!cancelled) setReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [applyExternalStore])

  // Midnight / simulate-next-day from main process
  useEffect(() => {
    return window.kawatodo.onStoreChanged((data) => {
      applyExternalStore(data)
    })
  }, [applyExternalStore])

  // Persist whenever store changes (after initial load)
  useEffect(() => {
    if (!ready) return
    if (skipPersistRef.current) {
      skipPersistRef.current = false
      return
    }
    void window.kawatodo.setStore(store)
  }, [store, ready])

  // Auto-resize window to content height
  useEffect(() => {
    if (!ready || !rootRef.current) return
    const el = rootRef.current
    const measure = () => {
      const h = Math.ceil(el.getBoundingClientRect().height) + 8
      window.kawatodo.resizeWindow(h)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [
    ready,
    store.tasks.length,
    store.completedTasksToday.length,
    celebrating,
    completedOpen,
  ])

  const persist = useCallback((next: KawatodoStore) => {
    storeRef.current = next
    setStore(next)
  }, [])

  const addTexts = useCallback(
    (texts: string[]) => {
      const cleaned = texts.map((t) => t.trim()).filter(Boolean)
      if (!cleaned.length) return
      const newTasks: Task[] = cleaned.map((text) => ({
        id: uuid(),
        text,
        completed: false,
        createdAt: new Date().toISOString(),
      }))
      const current = storeRef.current
      persist({
        ...current,
        tasks: [...current.tasks, ...newTasks],
        totalAddedToday: current.totalAddedToday + newTasks.length,
      })
    },
    [persist],
  )

  const { status: micStatus, interim, toggle: onMicToggle } = useVoiceTasks(addTexts)

  const onAddTyped = (text: string) => {
    addTexts(parseSpeechToTasks(text))
  }

  const awardPerfectDay = useCallback(
    (current: KawatodoStore): KawatodoStore => {
      if (current.todayBunnyAwarded) return current

      const base = SCORING.baseBunnyOnPerfect
      const bonus = SCORING.perfectBonusBunnies
      const today = todayKey()

      return {
        ...current,
        collection: current.collection + base + bonus,
        todayBunnyAwarded: true,
        todayBonusAwarded: true,
        streak: current.streak + 1,
        lastPerfectDate: today,
      }
    },
    [],
  )

  /**
   * Actually drop the task from the active list, record it under completed today,
   * and bump completedToday for the bunny meter.
   */
  const commitComplete = useCallback(
    (id: string) => {
      if (pendingCompleteRef.current !== id) return
      pendingCompleteRef.current = null
      if (completeTimerRef.current != null) {
        window.clearTimeout(completeTimerRef.current)
        completeTimerRef.current = null
      }

      const latest = storeRef.current
      const task = latest.tasks.find((t) => t.id === id)
      if (!task) {
        setExitingId((curr) => (curr === id ? null : curr))
        return
      }

      const record: CompletedTask = {
        id: task.id,
        text: task.text,
        completedAt: new Date().toISOString(),
      }

      const completedTasksToday: CompletedTask[] = [
        ...(latest.completedTasksToday ?? []),
        record,
      ]

      let next: KawatodoStore = {
        ...latest,
        tasks: latest.tasks.filter((t) => t.id !== id),
        completedTasksToday,
        // Count is always the list length — one source of truth
        completedToday: completedTasksToday.length,
      }

      let unlockedPerfect = false
      if (
        next.totalAddedToday > 0 &&
        next.completedToday >= next.totalAddedToday &&
        !next.todayBunnyAwarded
      ) {
        unlockedPerfect = true
        next = awardPerfectDay(next)
      }

      storeRef.current = next
      setStore(next)
      setExitingId((curr) => (curr === id ? null : curr))

      if (unlockedPerfect) {
        setCelebrating(true)
        playCelebrateChime()
        window.setTimeout(() => setCelebrating(false), 2800)
      }
    },
    [awardPerfectDay],
  )

  /** Check off → sparkle out → remove from list; still counts toward today. */
  const onComplete = (id: string) => {
    if (pendingCompleteRef.current || exitingId) return
    if (!storeRef.current.tasks.some((t) => t.id === id)) return

    pendingCompleteRef.current = id
    setExitingId(id)
    playSoftChime()

    // Fallback if animationend doesn't fire (reduced motion, etc.)
    completeTimerRef.current = window.setTimeout(() => {
      commitComplete(id)
    }, COMPLETE_EXIT_MS + 40)
  }

  /** Delete without counting as completed — shrinks today's added total. */
  const onDelete = (id: string) => {
    if (pendingCompleteRef.current === id || exitingId === id) return
    const current = storeRef.current
    if (!current.tasks.some((t) => t.id === id)) return
    persist({
      ...current,
      tasks: current.tasks.filter((t) => t.id !== id),
      totalAddedToday: Math.max(0, current.totalAddedToday - 1),
    })
  }

  const completed = store.completedTasksToday.length
  const total = store.totalAddedToday
  const score = dailyScore(completed, total)
  const allDone = total > 0 && completed >= total

  if (!ready) {
    return (
      <div className="widget widget--loading">
        <p className="loading-text">waking up…</p>
      </div>
    )
  }

  return (
    <div className="widget" ref={rootRef} style={{ width: WIDGET.width }}>
      <div className="widget__deco" aria-hidden>
        <span className="deco deco--1">
          <PixelSparkle size={12} />
        </span>
        <span className="deco deco--2">
          <PixelHeart size={12} />
        </span>
        <span className="deco deco--3">
          <PixelSparkle size={10} />
        </span>
      </div>

      <TitleBar onClose={() => window.kawatodo.closeWindow()} />
      <Affirmation />

      <BunnyMeter
        score={score}
        completed={completed}
        total={total}
        celebrating={celebrating || (store.todayBunnyAwarded && allDone)}
        showBonus={store.todayBonusAwarded}
      />

      <TaskList
        tasks={store.tasks}
        exitingId={exitingId}
        allDone={allDone}
        onComplete={onComplete}
        onExitComplete={commitComplete}
        onDelete={onDelete}
      />

      <TaskInput
        onAdd={onAddTyped}
        micStatus={micStatus}
        interim={interim}
        onMicToggle={onMicToggle}
      />

      <CompletedToday
        items={store.completedTasksToday}
        expanded={completedOpen}
        onToggle={() => setCompletedOpen((o) => !o)}
      />

      <StatsFooter streak={store.streak} collection={store.collection} />
    </div>
  )
}
