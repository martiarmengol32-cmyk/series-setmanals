import type { DayString, Elbow, Exercise, Workout, WorkoutEntry } from '../types'
import { addDays } from './week'

export interface WeeklyOptions {
  weekStart: DayString
  countFailure: boolean
  countDropset: boolean
}

export interface Contribution {
  workoutId: string
  entryId: string
  date: DayString
  exerciseId: string
  exerciseName: string
  variable: boolean
  /** True when the trained muscle depends on the elbow position. */
  needsElbow: boolean
  elbow: Elbow | null
  sets: number
}

export interface MuscleTotal {
  total: number
  contributions: Contribution[]
}

export interface WeeklyResult {
  byMuscle: Map<string, MuscleTotal>
  /** Sets of rows whose elbow position is unknown. They add to no muscle. */
  pendingElbow: Contribution[]
}

/** Muscles an exercise trains directly, or null when the elbow position is needed but unknown. */
export function directMuscles(exercise: Exercise, elbow: Elbow | null): string[] | null {
  if (!exercise.elbow) return [...new Set(exercise.muscleIds)]
  return elbow ? [exercise.elbow[elbow]] : null
}

/** Warm-up sets never count. */
export function countedSets(
  sets: WorkoutEntry['sets'],
  options: Pick<WeeklyOptions, 'countFailure' | 'countDropset'>,
): number {
  return (
    (sets.normal ?? 0) +
    (options.countFailure ? (sets.failure ?? 0) : 0) +
    (options.countDropset ? (sets.dropset ?? 0) : 0)
  )
}

/** Direct sets per muscle in the seven days from `weekStart`. Pure: nothing is modified. */
export function weeklySets(
  workouts: Workout[],
  exercises: Map<string, Exercise>,
  options: WeeklyOptions,
): WeeklyResult {
  const weekEnd = addDays(options.weekStart, 6)
  const byMuscle = new Map<string, MuscleTotal>()
  const pendingElbow: Contribution[] = []

  for (const workout of workouts) {
    if (workout.supersededBy || workout.date < options.weekStart || workout.date > weekEnd) continue
    for (const entry of workout.entries) {
      const exercise = entry.exerciseId ? exercises.get(entry.exerciseId) : undefined
      const sets = countedSets(entry.sets, options)
      if (!exercise || sets === 0) continue

      const contribution: Contribution = {
        workoutId: workout.id,
        entryId: entry.id,
        date: workout.date,
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        variable: exercise.variable,
        needsElbow: Boolean(exercise.elbow),
        elbow: exercise.elbow ? entry.elbow : null,
        sets,
      }
      const muscleIds = directMuscles(exercise, entry.elbow)
      if (!muscleIds) {
        pendingElbow.push(contribution)
        continue
      }
      for (const id of muscleIds) {
        const current = byMuscle.get(id) ?? { total: 0, contributions: [] }
        current.total += sets
        current.contributions.push(contribution)
        byMuscle.set(id, current)
      }
    }
  }
  return { byMuscle, pendingElbow }
}
