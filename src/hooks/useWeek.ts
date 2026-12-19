import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db, getSettings } from '../db/db'
import { draftPlan } from '../db/plans'
import { resolveWorkouts, toLookup } from '../lib/hevy/map'
import { planEffect } from '../lib/plan'
import { missingSets, targetFor, type MuscleRow } from '../lib/targets'
import { addDays } from '../lib/week'
import { countedSets, weeklySets, type Contribution } from '../lib/weeklySets'
import type { DayString } from '../types'

export interface DashboardRow extends MuscleRow {
  target: number
  /** Total once today's plan is done. Same as total when the plan does not touch the muscle. */
  after: number
  contributions: Contribution[]
}

export const useSettings = () => useLiveQuery(getSettings)

/** Everything the dashboard shows for one week, recalculated whenever the data changes. */
export function useWeek(weekStart: DayString) {
  const settings = useSettings()
  const muscles = useLiveQuery(() => db.muscles.orderBy('order').toArray())
  const exercises = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])))
  const workouts = useLiveQuery(
    () => db.workouts.where('date').between(weekStart, addDays(weekStart, 6), true, true).toArray(),
    [weekStart],
  )

  const hevyMap = useLiveQuery(() => db.hevyMap.toArray())

  // null: loaded, but there is no draft.
  const plan = useLiveQuery(async () => (await draftPlan()) ?? null)

  return useMemo(() => {
    if (!settings || !muscles || !exercises || !workouts || !hevyMap || plan === undefined) return undefined
    const lookup = toLookup(hevyMap)
    const options = { ...settings, weekStart }
    const resolved = resolveWorkouts(workouts, lookup)
    const result = weeklySets(resolved, exercises, options)
    const effect = plan ? planEffect(resolved, exercises, options, plan) : undefined
    const rows: DashboardRow[] = muscles
      .filter((muscle) => !muscle.hidden)
      .map((muscle) => {
        const { total, contributions } = result.byMuscle.get(muscle.id) ?? { total: 0, contributions: [] }
        const target = targetFor(muscle, settings.targets)
        return { muscle, total, contributions, target, after: effect?.get(muscle.id)?.after ?? total, missing: missingSets(total, target) }
      })

    // Hevy titles nobody has matched yet: shown, so their sets are never lost in silence.
    const unmapped = new Map<string, number>()
    for (const { hevyTitle, sets } of workouts.flatMap((w) => w.entries)) {
      if (hevyTitle && !lookup(hevyTitle)) {
        unmapped.set(hevyTitle, (unmapped.get(hevyTitle) ?? 0) + countedSets(sets, settings))
      }
    }
    return { settings, exercises, plan: plan ?? undefined, unmapped, rows, pendingElbow: result.pendingElbow }
  }, [settings, muscles, exercises, workouts, hevyMap, plan, weekStart])
}
