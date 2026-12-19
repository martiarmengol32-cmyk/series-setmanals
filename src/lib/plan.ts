import type { Exercise, Plan, Workout } from '../types'
import { weeklySets, type WeeklyOptions } from './weeklySets'

/** The plan as if it had been trained. Used both for the preview and when it is finished. */
export function planToWorkout(plan: Plan, title: string): Workout {
  return {
    id: `workout-${plan.id}`,
    date: plan.date,
    title,
    source: 'plan',
    planId: plan.id,
    entries: plan.items.map(({ id, exerciseId, sets, elbow }) => ({ id, exerciseId, elbow, sets: { normal: sets } })),
  }
}

export interface Effect {
  before: number
  after: number
}

/** Weekly sets before and after the plan, for the muscles it touches. Pure: nothing is modified. */
export function planEffect(
  workouts: Workout[],
  exercises: Map<string, Exercise>,
  options: WeeklyOptions,
  plan: Plan,
): Map<string, Effect> {
  const saved = weeklySets(workouts, exercises, options).byMuscle
  const planned = weeklySets([planToWorkout(plan, '')], exercises, options).byMuscle
  return new Map(
    [...planned].map(([id, { total }]) => {
      const before = saved.get(id)?.total ?? 0
      return [id, { before, after: before + total }]
    }),
  )
}
