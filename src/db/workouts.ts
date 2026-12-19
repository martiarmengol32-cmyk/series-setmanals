import type { DayString, Workout } from '../types'
import { db } from './db'

export type WorkoutProblem = 'date' | 'future' | 'empty' | 'elbow'

export const newWorkout = (date: DayString, title: string): Workout => ({
  id: `manual-${Date.now()}`, date, title, source: 'manual', entries: [],
})

/** Saves a new or edited workout of any origin. Returns what is wrong with it, or null once saved. */
export async function saveWorkout(draft: Workout, today: DayString): Promise<WorkoutProblem | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return 'date'
  if (draft.date > today) return 'future'
  const entries = draft.entries
    .map((entry) => ({ ...entry, sets: Object.fromEntries(Object.entries(entry.sets).filter(([, n]) => n > 0)) }))
    .filter((entry) => Object.keys(entry.sets).length > 0)
  if (entries.length === 0) return 'empty'

  return db.transaction('rw', db.workouts, db.plans, db.exercises, async () => {
    // Imported rows may still wait for an elbow. Rows added by hand may not.
    const exercises = await db.exercises.bulkGet(entries.map((e) => e.exerciseId ?? ''))
    if (entries.some((entry, i) => !entry.hevyTitle && exercises[i]?.elbow && !entry.elbow)) return 'elbow'
    await db.workouts.put({ ...draft, entries })
    // A finished plan can be reopened, so it has to follow the changes.
    if (draft.planId) {
      const items = entries.map(({ id, exerciseId = '', elbow, sets }) => ({ id, exerciseId, elbow, sets: sets.normal ?? 1 }))
      await db.plans.update(draft.planId, { date: draft.date, items })
    }
    return null
  })
}

/** Finished plans replaced by these workouts count again. */
export async function restoreReplaced(removed: Set<string>): Promise<void> {
  await db.workouts.where('source').equals('plan').modify((workout) => {
    if (workout.supersededBy && removed.has(workout.supersededBy)) delete workout.supersededBy
  })
}

/** Deletes one workout. Hevy ones are remembered, because every export brings the whole history again. */
export async function deleteWorkout(id: string): Promise<void> {
  await db.transaction('rw', [db.workouts, db.plans, db.imports, db.deletedHevy], async () => {
    const workout = await db.workouts.get(id)
    if (!workout) return
    await db.workouts.delete(id)
    await restoreReplaced(new Set([id]))
    if (workout.planId) await db.plans.delete(workout.planId)
    if (workout.hevyKey) await db.deletedHevy.put({ hevyKey: workout.hevyKey })
    const source = workout.importId ? await db.imports.get(workout.importId) : undefined
    if (source) {
      if (source.workoutCount > 1) await db.imports.update(source.id, { workoutCount: source.workoutCount - 1 })
      else await db.imports.delete(source.id)
    }
  })
}

/** The next import brings back the Hevy workouts that were deleted one by one. */
export const forgetDeletedHevy = () => db.deletedHevy.clear()
