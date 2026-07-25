/**
 * Shared type declarations for the renderer ↔ preload bridge.
 */
export interface Task {
  id: string
  text: string
  completed: boolean
  createdAt: string
}

export interface CompletedTask {
  id: string
  text: string
  completedAt: string
}

export interface KawatodoStore {
  date: string
  tasks: Task[]
  completedTasksToday: CompletedTask[]
  completedToday: number
  totalAddedToday: number
  streak: number
  collection: number
  todayBunnyAwarded: boolean
  todayBonusAwarded: boolean
  lastPerfectDate: string | null
  openAtLogin: boolean
}

export type TranscribeResult =
  | { ok: true; text: string }
  | { ok: false; error: string }

export interface KawatodoApi {
  getStore: () => Promise<KawatodoStore>
  setStore: (data: KawatodoStore) => Promise<boolean>
  simulateNextDay: () => Promise<KawatodoStore>
  onStoreChanged: (callback: (store: KawatodoStore) => void) => () => void
  closeWindow: () => void
  resizeWindow: (height: number) => void
  transcribeAudio: (
    audioBytes: Uint8Array,
    mimeType: string,
  ) => Promise<TranscribeResult>
}

declare global {
  interface Window {
    kawatodo: KawatodoApi
  }
}

export {}
