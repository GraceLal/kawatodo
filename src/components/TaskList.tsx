import type { Task } from '../types'
import { COPY } from '../theme'
import { PixelHeart, PixelSparkle, PixelX } from './PixelIcons'

interface TaskListProps {
  tasks: Task[]
  exitingId: string | null
  allDone?: boolean
  onComplete: (id: string) => void
  /** Fired when the exit animation finishes — parent removes the task from state. */
  onExitComplete: (id: string) => void
  onDelete: (id: string) => void
}

export function TaskList({
  tasks,
  exitingId,
  allDone = false,
  onComplete,
  onExitComplete,
  onDelete,
}: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <p className="empty-state pixel-panel">
        {allDone ? COPY.allDone : COPY.emptyState}
      </p>
    )
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => {
        const exiting = exitingId === task.id
        return (
          <li
            key={task.id}
            className={`task-row ${exiting ? 'task-row--exiting' : ''}`}
            onAnimationEnd={(e) => {
              // Ignore bubbled sparkle-burst animation; only the row exit counts.
              if (e.target !== e.currentTarget) return
              if (!exiting) return
              if (e.animationName !== 'task-exit') return
              onExitComplete(task.id)
            }}
          >
            <button
              type="button"
              className={`pixel-check ${exiting ? 'pixel-check--on' : ''}`}
              onClick={() => onComplete(task.id)}
              disabled={!!exitingId}
              aria-label="Mark complete"
            >
              {exiting ? <PixelHeart size={12} /> : null}
            </button>
            <span className="task-text">{task.text}</span>
            {exiting && (
              <span className="sparkle-burst" aria-hidden>
                <PixelSparkle size={10} />
                <PixelHeart size={10} />
                <PixelSparkle size={10} />
              </span>
            )}
            <button
              type="button"
              className="task-delete"
              onClick={() => onDelete(task.id)}
              disabled={!!exitingId}
              aria-label={`Delete ${task.text}`}
            >
              <PixelX size={10} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
