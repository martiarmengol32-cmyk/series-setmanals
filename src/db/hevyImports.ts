import { toLookup } from '../lib/hevy/map'
import type { ParsedWorkout } from '../lib/hevy/parseCsv'
import type { Elbow, HevyMapEntry, WeightUnit } from '../types'
import { db, getSettings } from './db'
import { buildHevyMap } from './seed'
import { restoreReplaced } from './workouts'

/** Hevy workouts an import has to skip: the ones in the app and the ones the user deleted. */
export async function importedKeys(): Promise<Set<string>> {
  const saved = (await db.workouts.orderBy('hevyKey').keys()) as string[]
  return new Set([...saved, ...(await db.deletedHevy.toCollection().primaryKeys())])
}

export const saveHevyMatch = (entry: HevyMapEntry) => db.hevyMap.put(entry)
export const deleteHevyMatch = (title: string) => db.hevyMap.delete(title)

/** Puts the original matches back. Matches added by the user stay. */
export const restoreHevyMap = () => db.hevyMap.bulkPut(buildHevyMap())

/** Gives imported rows that still have no elbow the default one of the map. */
export async function fillPendingElbows() {
  const lookup = toLookup(await db.hevyMap.toArray())
  const withElbow = (entries: ParsedWorkout['entries']) =>
    entries.map((entry) => ({
      ...entry,
      elbow: entry.elbow ?? (entry.hevyTitle ? (lookup(entry.hevyTitle)?.defaultElbow ?? null) : null),
    }))
  await db.workouts.where('source').equals('hevy').modify((workout) => {
    workout.entries = withElbow(workout.entries)
  })
  return withElbow
}

/** Overwrites the elbow of every imported entry with that Hevy title. Returns how many changed. */
export async function applyElbowToImported(title: string, elbow: Elbow): Promise<number> {
  let changed = 0
  await db.workouts.where('source').equals('hevy').modify((workout) => {
    for (const entry of workout.entries) {
      if (entry.hevyTitle !== title || entry.elbow === elbow) continue
      entry.elbow = elbow
      changed++
    }
  })
  return changed
}

/**
 * Saves the new workouts. Workouts already in the app are skipped, so importing the same file
 * twice changes nothing. Rows get the default elbow of the map, and older rows still waiting
 * for an elbow are completed too. Returns how many workouts were added.
 */
export async function importWorkouts(
  fileName: string,
  workouts: ParsedWorkout[],
  weightUnit: WeightUnit | null = null,
  now = new Date(),
): Promise<number> {
  return db.transaction('rw', [db.workouts, db.imports, db.hevyMap, db.plans, db.settings, db.deletedHevy], async () => {
    const withElbow = await fillPendingElbows()

    const known = await importedKeys()
    const added = workouts.filter((w) => !known.has(w.hevyKey))
    if (added.length === 0) return 0
    const importId = `import-${now.getTime()}`
    await db.imports.add({ id: importId, importedAt: now.toISOString(), fileName, workoutCount: added.length, weightUnit })
    await db.workouts.bulkAdd(
      added.map((w) => ({ ...w, id: `hevy\n${w.hevyKey}`, source: 'hevy', importId, entries: withElbow(w.entries) })),
    )

    // The real workout takes the place of whatever was planned for the same day.
    const byDate = new Map(added.map((w) => [w.date, `hevy\n${w.hevyKey}`]))
    await db.workouts.where('source').equals('plan').modify((workout) => {
      workout.supersededBy ??= byDate.get(workout.date)
    })
    if ((await getSettings()).autoClosePlan) {
      await db.plans
        .where('status')
        .equals('draft')
        .and((plan) => byDate.has(plan.date))
        .modify({ status: 'closed' })
    }
    return added.length
  })
}

/** Removes an import and its workouts. The exercise map stays. */
export async function deleteImport(importId: string): Promise<void> {
  await db.transaction('rw', db.workouts, db.imports, async () => {
    const removed = new Set(await db.workouts.where('importId').equals(importId).primaryKeys())
    await db.workouts.bulkDelete([...removed])
    await restoreReplaced(removed)
    await db.imports.delete(importId)
  })
}

export async function setEntryElbow(workoutId: string, entryId: string, elbow: Elbow): Promise<void> {
  await db.workouts.where('id').equals(workoutId).modify((workout) => {
    const entry = workout.entries.find((e) => e.id === entryId)
    if (entry) entry.elbow = elbow
  })
}
