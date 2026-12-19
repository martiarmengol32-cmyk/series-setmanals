import type { HevyMapEntry, Workout } from '../../types'

export type HevyLookup = (title: string) => HevyMapEntry | undefined

/** Finds a title by its exact name first, and ignoring upper and lower case only if that fails. */
export function toLookup(entries: HevyMapEntry[]): HevyLookup {
  const exact = new Map(entries.map((entry) => [entry.hevyTitle, entry]))
  const loose = new Map(entries.map((entry) => [entry.hevyTitle.toLowerCase(), entry]))
  return (title) => exact.get(title) ?? loose.get(title.toLowerCase())
}

/** Fills in the catalogue exercise of every Hevy entry, so a corrected map also corrects the past. */
export function resolveWorkouts(workouts: Workout[], lookup: HevyLookup): Workout[] {
  return workouts.map((workout) => ({
    ...workout,
    entries: workout.entries.map((entry) =>
      entry.hevyTitle ? { ...entry, exerciseId: lookup(entry.hevyTitle)?.exerciseId } : entry,
    ),
  }))
}
