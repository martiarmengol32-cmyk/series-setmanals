import type { Elbow, Exercise, Muscle, Targets } from '../types'
import { targetFor } from './targets'
import type { Usage } from './usage'

export interface SuggestInput {
  /** Weekly totals, with today's plan already added. */
  rows: { muscle: Muscle; total: number }[]
  targets: Targets
  exercises: Map<string, Exercise>
  usage: Usage
  /** Exercises already in the plan, which are not suggested again. */
  planned: Set<string>
  /** Including today. */
  daysLeft: number
  includeZero: boolean
  perMuscle: number
  preferDone: boolean
}

export interface ExerciseOption {
  exercise: Exercise
  elbow: Elbow | null
}

export interface Suggestion {
  muscle: Muscle
  total: number
  missing: number
  /** Sets per remaining day to reach the target. */
  perDay: number
  options: ExerciseOption[]
}

/** The elbow position (if any) that makes an exercise train the muscle, or undefined if none does. */
function elbowFor(exercise: Exercise, muscleId: string): Elbow | null | undefined {
  if (!exercise.elbow) return exercise.muscleIds.includes(muscleId) ? null : undefined
  if (exercise.elbow.open === muscleId) return 'open'
  return exercise.elbow.closed === muscleId ? 'closed' : undefined
}

/** Muscles below their weekly target, most missing sets first, with exercises to fix it. */
export function suggest(input: SuggestInput): Suggestion[] {
  const { exercises, usage, planned, preferDone } = input
  const available = [...exercises.values()].filter((e) => !e.archived && !planned.has(e.id))

  return input.rows
    .filter((row) => row.total > 0 || input.includeZero)
    .map(({ muscle, total }) => ({ muscle, total, missing: targetFor(muscle, input.targets) - total }))
    .filter((row) => row.missing > 0)
    .sort((a, b) => b.missing - a.missing || a.muscle.order - b.muscle.order)
    .map((row) => ({
      ...row,
      perDay: Math.ceil(row.missing / Math.max(1, input.daysLeft)),
      options: available
        .flatMap((exercise) => {
          const elbow = elbowFor(exercise, row.muscle.id)
          return elbow === undefined ? [] : [{ exercise, elbow, times: usage.times(exercise.id, elbow) }]
        })
        // Done more often first if wanted, then the ones that focus on fewer muscles.
        .sort(
          (a, b) =>
            (preferDone ? b.times - a.times : 0) || a.exercise.muscleIds.length - b.exercise.muscleIds.length,
        )
        .slice(0, input.perMuscle)
        .map(({ exercise, elbow }) => ({ exercise, elbow })),
    }))
}
