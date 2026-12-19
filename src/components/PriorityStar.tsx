import { db } from '../db/db'
import { t } from '../i18n/ca'
import type { Muscle } from '../types'

export const togglePriority = (muscle: Muscle) => db.muscles.update(muscle.id, { priority: !muscle.priority })

export function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PriorityStar({ muscle }: { muscle: Muscle }) {
  return (
    <button
      className={`star ${muscle.priority ? 'on' : ''}`}
      aria-pressed={muscle.priority}
      aria-label={muscle.priority ? t.removePriority(muscle.name) : t.addPriority(muscle.name)}
      onClick={() => togglePriority(muscle)}
    >
      <StarIcon filled={muscle.priority} />
    </button>
  )
}
