import { useCallback, useRef, useState } from 'react'
import { parseSpeechToTasks } from '../lib/helpers'
import { COPY } from '../theme'

export type MicStatus = 'idle' | 'listening' | 'thinking' | 'unsupported' | 'error'

type RecorderHandles = {
  stream: MediaStream
  recorder: MediaRecorder
  chunks: Blob[]
  mimeType: string
}

/**
 * On-device voice via MediaRecorder → main-process whisper.cpp.
 * Toggle: press to start, press again to stop (does not auto-end).
 *
 * Root cause of prior failures:
 * - Old Web Speech path used continuous=false + onend → instant stop
 * - ScriptProcessor PCM path was fragile in Electron and errors surfaced as
 *   opaque "not defined" / crashy failures when the bridge or AudioContext
 *   wasn't ready — replaced with MediaRecorder + explicit kawatodo guards.
 */
export function useVoiceTasks(onTasks: (tasks: string[]) => void) {
  const [status, setStatus] = useState<MicStatus>('idle')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)

  const listeningRef = useRef(false)
  const startingRef = useRef(false)
  const recorderRef = useRef<RecorderHandles | null>(null)
  const onTasksRef = useRef(onTasks)
  onTasksRef.current = onTasks

  const showError = useCallback((code: string, detail: string) => {
    const message = detail ? `${code}: ${detail}` : code
    console.error('[mic]', code, detail)
    setError(message)
    setStatus('error')
    setInterim(message)
    listeningRef.current = false
    setTimeout(() => {
      setStatus('idle')
      setInterim('')
    }, 3200)
  }, [])

  const cleanupRecorder = useCallback(() => {
    const rec = recorderRef.current
    recorderRef.current = null
    if (!rec) return
    try {
      if (rec.recorder.state !== 'inactive') {
        rec.recorder.ondataavailable = null
        rec.recorder.onerror = null
        rec.recorder.onstop = null
        try {
          rec.recorder.stop()
        } catch {
          // already stopped
        }
      }
      rec.stream.getTracks().forEach((t) => t.stop())
    } catch (err) {
      console.error('[mic] cleanup error', err)
    }
  }, [])

  const finishAndTranscribe = useCallback(
    async (blob: Blob, mimeType: string) => {
      cleanupRecorder()

      if (!blob || blob.size < 64) {
        showError('no-speech', 'no audio captured — try again')
        return
      }

      if (!window.kawatodo?.transcribeAudio) {
        showError(
          'not-defined',
          'voice bridge missing (window.kawatodo) — restart the app',
        )
        return
      }

      setStatus('thinking')
      setInterim(COPY.micThinking)

      try {
        const buffer = await blob.arrayBuffer()
        const bytes = new Uint8Array(buffer)
        console.log('[mic] sending', bytes.byteLength, 'bytes,', mimeType)

        const result = await window.kawatodo.transcribeAudio(bytes, mimeType)
        if (!result.ok) {
          showError('whisper', result.error)
          return
        }

        const text = result.text.trim()
        console.log('[whisper] transcript:', text || '(empty)')
        if (text) {
          const tasks = parseSpeechToTasks(text)
          if (tasks.length) onTasksRef.current(tasks)
        } else {
          // Empty transcript isn't fatal — just go idle
          console.warn('[whisper] empty transcript')
        }
        setError(null)
        setStatus('idle')
        setInterim('')
      } catch (err) {
        const name = err instanceof Error ? err.name : 'Error'
        const message = err instanceof Error ? err.message : String(err)
        showError(name, message)
      } finally {
        listeningRef.current = false
      }
    },
    [cleanupRecorder, showError],
  )

  const startRecording = useCallback(async () => {
    if (listeningRef.current || startingRef.current) return

    if (!window.kawatodo) {
      showError(
        'not-defined',
        'window.kawatodo is not defined — preload failed; restart the app',
      )
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      showError('unsupported', 'getUserMedia unavailable in this context')
      return
    }

    if (typeof MediaRecorder === 'undefined') {
      showError('unsupported', 'MediaRecorder is not defined in this context')
      return
    }

    startingRef.current = true
    setError(null)

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      })

      if (listeningRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }

      const mimeType = pickRecorderMime()
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)
      const chunks: Blob[] = []
      const usedMime = recorder.mimeType || mimeType || 'audio/webm'

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data)
      }

      recorder.onerror = (event) => {
        const err = (event as ErrorEvent).error
        const name = err?.name || 'MediaRecorderError'
        const message = err?.message || 'recorder failed'
        console.error('[mic] MediaRecorder onerror:', name, message, err)
        cleanupRecorder()
        showError(name, message)
      }

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: usedMime })
        void finishAndTranscribe(blob, usedMime)
      }

      recorderRef.current = { stream, recorder, chunks, mimeType: usedMime }
      listeningRef.current = true
      setStatus('listening')
      setInterim(COPY.micListening)
      recorder.start(250) // timeslice so we always get chunks
      console.log('[mic] recording started,', usedMime)
    } catch (err) {
      const name =
        err && typeof err === 'object' && 'name' in err
          ? String((err as { name: string }).name)
          : 'Error'
      const message = err instanceof Error ? err.message : String(err)
      // not-allowed | NotFoundError | NotReadableError | AbortError | …
      console.error('[mic] start failed:', name, message, err)
      showError(name || 'audio-capture', message)
    } finally {
      startingRef.current = false
    }
  }, [cleanupRecorder, finishAndTranscribe, showError])

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current
    if (!listeningRef.current || !rec) return
    listeningRef.current = false
    console.log('[mic] stop requested — sending to whisper…')
    setStatus('thinking')
    setInterim(COPY.micThinking)
    try {
      if (rec.recorder.state === 'recording') {
        rec.recorder.stop() // triggers onstop → finishAndTranscribe
      } else {
        void finishAndTranscribe(new Blob(rec.chunks, { type: rec.mimeType }), rec.mimeType)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      showError('stop-failed', message)
    }
  }, [finishAndTranscribe, showError])

  const toggle = useCallback(() => {
    if (status === 'thinking' || startingRef.current) return

    if (listeningRef.current || status === 'listening') {
      stopRecording()
      return
    }

    void startRecording()
  }, [status, startRecording, stopRecording])

  return { status, interim, error, toggle }
}

function pickRecorderMime(): string | undefined {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ]
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type
  }
  return undefined
}
