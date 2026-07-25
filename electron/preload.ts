/**
 * Preload bridge — exposes a tiny, typed API to the React UI.
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { KawatodoStore } from './store'

export type TranscribeResult =
  | { ok: true; text: string }
  | { ok: false; error: string }

const kawatodoApi = {
  getStore: (): Promise<KawatodoStore> => ipcRenderer.invoke('store:get'),
  setStore: (data: KawatodoStore): Promise<boolean> =>
    ipcRenderer.invoke('store:set', data),
  /** Runs the same rollover as local midnight (for testing). */
  simulateNextDay: (): Promise<KawatodoStore> =>
    ipcRenderer.invoke('store:simulate-day'),
  /** Main-process day rollover (midnight or test) pushes the new store here. */
  onStoreChanged: (callback: (store: KawatodoStore) => void): (() => void) => {
    const handler = (_event: IpcRendererEvent, store: KawatodoStore) => {
      callback(store)
    }
    ipcRenderer.on('store:changed', handler)
    return () => {
      ipcRenderer.removeListener('store:changed', handler)
    }
  },
  closeWindow: () => ipcRenderer.send('window:close'),
  resizeWindow: (height: number) => ipcRenderer.send('window:resize', height),
  /**
   * Send recorded audio bytes to local whisper.cpp.
   * Pass a plain Uint8Array (not a view into a detached buffer) for IPC cloning.
   */
  transcribeAudio: (
    audioBytes: Uint8Array,
    mimeType: string,
  ): Promise<TranscribeResult> => {
    // Copy into a fresh ArrayBuffer so contextBridge structured-clone is happy
    const copy = audioBytes.buffer.slice(
      audioBytes.byteOffset,
      audioBytes.byteOffset + audioBytes.byteLength,
    )
    return ipcRenderer.invoke('whisper:transcribe', copy, mimeType)
  },
}

contextBridge.exposeInMainWorld('kawatodo', kawatodoApi)

export type KawatodoApi = typeof kawatodoApi
