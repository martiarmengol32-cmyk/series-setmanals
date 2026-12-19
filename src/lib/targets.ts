import type { Muscle, Targets } from '../types'

export interface MuscleRow {
  muscle: Muscle
  total: number
  missing: number | null
}

export function targetFor(muscle: Muscle, targets: Targets): number {
  return muscle.customTarget ?? (muscle.priority ? targets.priority : targets.normal)
}

/** Sets left to reach the target, or null for a muscle that has not been started this week. */
export function missingSets(total: number, target: number): number | null {
  return total === 0 ? null : Math.max(0, target - total)
}

/** Most missing sets first. Ties: fewer sets first, then the user's own order. */
export function sortByNeed<T extends MuscleRow>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => (b.missing ?? 0) - (a.missing ?? 0) || a.total - b.total || a.muscle.order - b.muscle.order,
  )
}
