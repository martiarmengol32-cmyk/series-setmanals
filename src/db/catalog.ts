import { resolveWorkouts, toLookup } from '../lib/hevy/map'
import { normalize } from '../lib/search'
import type { Exercise } from '../types'
import { db } from './db'
import { buildExercises } from './seed'

export type ExerciseProblem = 'name' | 'duplicate' | 'muscles'

/** Saves a new or edited exercise. Returns what is wrong with it, or null once saved. */
export async function saveExercise(draft: Exercise): Promise<ExerciseProblem | null> {
  const exercise = { ...draft, name: draft.name.trim(), muscleIds: draft.elbow ? [] : draft.muscleIds }
  if (!exercise.name) return 'name'
  if (exercise.elbow ? !exercise.elbow.open || !exercise.elbow.closed : exercise.muscleIds.length === 0) return 'muscles'
  return db.transaction('rw', db.exercises, async () => {
    const name = normalize(exercise.name)
    const repeated = await db.exercises.filter((e) => e.id !== exercise.id && normalize(e.name) === name).count()
    if (repeated > 0) return 'duplicate'
    await db.exercises.put(exercise)
    return null
  })
}

/** Number of workouts, open plans and templates that include the exercise. */
export async function exerciseUses(id: string): Promise<number> {
  const lookup = toLookup(await db.hevyMap.toArray())
  const workouts = resolveWorkouts(await db.workouts.toArray(), lookup)
  const drafts = await db.plans.where('status').equals('draft').toArray()
  const templates = await db.templates.toArray()
  return (
    workouts.filter((w) => w.entries.some((e) => e.exerciseId === id)).length +
    [...drafts, ...templates].filter((p) => p.items.some((i) => i.exerciseId === id)).length
  )
}

/** Deletes an exercise nobody uses. Returns false, without deleting, if it is in use. */
export async function deleteExercise(id: string): Promise<boolean> {
  return db.transaction('rw', [db.exercises, db.hevyMap, db.workouts, db.plans, db.templates], async () => {
    if ((await exerciseUses(id)) > 0) return false
    await db.hevyMap.filter((entry) => entry.exerciseId === id).delete()
    await db.exercises.delete(id)
    return true
  })
}

export const archiveExercise = (id: string, archived: boolean) => db.exercises.update(id, { archived })

/** Reloads the original exercises. Own exercises have other ids, so they stay as they are. */
export const restoreCatalog = () => db.exercises.bulkPut(buildExercises())
