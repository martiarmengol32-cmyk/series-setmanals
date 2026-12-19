import type { Elbow, Workout } from '../types'

export interface Usage {
  /** Workouts that included the exercise, with that elbow position for rows. */
  times: (exerciseId: string, elbow: Elbow | null) => number
  lastElbow: (exerciseId: string) => Elbow | null
}

/** Which exercises have been done, from workouts whose Hevy titles are already resolved. */
export function exerciseUsage(workouts: Workout[]): Usage {
  const key = (id: string, elbow: Elbow | null) => `${id}|${elbow ?? ''}`
  const times = new Map<string, number>()
  const last = new Map<string, Elbow>()
  const when = (w: Workout) => `${w.date} ${w.startTime ?? ''}`

  for (const workout of [...workouts].sort((a, b) => when(a).localeCompare(when(b)))) {
    if (workout.supersededBy) continue
    for (const { exerciseId, elbow } of workout.entries) {
      if (!exerciseId) continue
      times.set(key(exerciseId, elbow), (times.get(key(exerciseId, elbow)) ?? 0) + 1)
      if (elbow) last.set(exerciseId, elbow)
    }
  }
  return {
    times: (id, elbow) => times.get(key(id, elbow)) ?? 0,
    lastElbow: (id) => last.get(id) ?? null,
  }
}
