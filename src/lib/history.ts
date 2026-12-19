import type { Band, DayString, Exercise, Workout } from '../types'
import { addDays } from './week'
import { weeklySets, type WeeklyOptions } from './weeklySets'

export interface HistoryWeek {
  weekStart: DayString
  /** Sets per muscle id. Muscles without sets are missing. */
  totals: Map<string, number>
}

/**
 * The last `weeks` weeks, oldest first and ending with the current one.
 * Weeks before the first workout are left out: they are unknown, not zero.
 */
export function weeklyHistory(
  workouts: Workout[],
  exercises: Map<string, Exercise>,
  options: WeeklyOptions,
  weeks: number,
): HistoryWeek[] {
  const first = workouts.reduce<DayString | null>((min, w) => (min === null || w.date < min ? w.date : min), null)
  if (first === null) return []
  return Array.from({ length: weeks }, (_, i) => addDays(options.weekStart, -7 * (weeks - 1 - i)))
    .filter((weekStart) => addDays(weekStart, 6) >= first)
    .map((weekStart) => {
      const { byMuscle } = weeklySets(workouts, exercises, { ...options, weekStart })
      return { weekStart, totals: new Map([...byMuscle].map(([id, { total }]) => [id, total])) }
    })
}

/** Thresholds worth drawing: the ones reached, plus the next one above as a reference. */
export function thresholdsUpTo(bands: Band[], top: number): number[] {
  const mins = bands.map((band) => band.min).sort((a, b) => a - b).slice(1)
  const next = mins.findIndex((min) => min > top)
  return next === -1 ? mins : mins.slice(0, next + 1)
}
