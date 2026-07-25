import { useState, type FormEvent } from 'react'
import { COPY } from '../theme'
import type { MicStatus } from '../hooks/useVoiceTasks'
import { BunnySprite } from './BunnySprite'
import { PixelMic, PixelPlus, PixelRecordDot } from './PixelIcons'

interface TaskInputProps {
  onAdd: (text: string) => void
  micStatus: MicStatus
  interim: string
  onMicToggle: () => void
}

export function TaskInput({ onAdd, micStatus, interim, onMicToggle }: TaskInputProps) {
  const [value, setValue] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onAdd(trimmed)
    setValue('')
  }

  const isLive = micStatus === 'listening'
  const isThinking = micStatus === 'thinking'
  const isBusy = isLive || isThinking

  const label = isThinking
    ? COPY.micThinking
    : isLive
      ? COPY.micListening
      : micStatus === 'unsupported'
        ? 'Speech not supported'
        : micStatus === 'error'
          ? interim || 'mic error'
          : COPY.micIdle

  return (
    <form className="task-input pixel-panel" onSubmit={submit}>
      <input
        type="text"
        className="task-input__field"
        placeholder={interim || COPY.placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label="New task"
        disabled={isThinking}
      />
      <button
        type="button"
        className={[
          'mic-btn',
          isLive ? 'mic-btn--live' : '',
          isThinking ? 'mic-btn--thinking' : '',
          micStatus === 'error' ? 'mic-btn--error' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={onMicToggle}
        disabled={micStatus === 'unsupported' || isThinking}
        title={label}
        aria-label={isLive ? 'Stop listening' : isThinking ? 'Transcribing' : 'Add by voice'}
        aria-pressed={isLive}
      >
        {isThinking ? (
          <BunnySprite size={20} />
        ) : isLive ? (
          <PixelRecordDot size={14} />
        ) : (
          <PixelMic size={18} />
        )}
      </button>
      <button type="submit" className="add-btn" aria-label="Add task" disabled={isBusy}>
        <PixelPlus size={18} />
      </button>
    </form>
  )
}
