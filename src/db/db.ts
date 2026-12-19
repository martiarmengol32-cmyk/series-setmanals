import Dexie, { type EntityTable } from 'dexie'
import { DEFAULT_SETTINGS } from '../config/defaults'
import type { DeletedHevy, Exercise, HevyImport, HevyMapEntry, Muscle, Plan, Settings, Template, Workout } from '../types'
import { buildExercises, buildHevyMap, buildMuscles } from './seed'

interface SettingsRow {
  id: 'main'
  value: Partial<Settings>
}

export const db = new Dexie('series-setmanals') as Dexie & {
  muscles: EntityTable<Muscle, 'id'>
  exercises: EntityTable<Exercise, 'id'>
  workouts: EntityTable<Workout, 'id'>
  settings: EntityTable<SettingsRow, 'id'>
  hevyMap: EntityTable<HevyMapEntry, 'hevyTitle'>
  imports: EntityTable<HevyImport, 'id'>
  plans: EntityTable<Plan, 'id'>
  templates: EntityTable<Template, 'id'>
  deletedHevy: EntityTable<DeletedHevy, 'hevyKey'>
}

db.version(1).stores({
  muscles: 'id, order',
  exercises: 'id, name, *muscleIds',
  workouts: 'id, date, source, &hevyKey, importId',
  settings: 'id',
})

db.version(2)
  .stores({ hevyMap: 'hevyTitle, status', imports: 'id, importedAt' })
  .upgrade(async (tx) => {
    await tx.table('hevyMap').bulkAdd(buildHevyMap())
    // Phase 1 shipped sample workouts. Real ones replace them.
    await tx.table('workouts').where('source').equals('sample').delete()
  })

db.version(3).stores({ plans: 'id, date, status' })

db.version(4).stores({ templates: 'id', deletedHevy: 'hevyKey' })

// Runs once, when the database is first created on the device.
export async function seed(): Promise<void> {
  await db.muscles.bulkAdd(buildMuscles())
  await db.exercises.bulkAdd(buildExercises())
  await db.hevyMap.bulkAdd(buildHevyMap())
}
db.on('populate', seed)

/** Missing keys (settings saved by an older version) fall back to the defaults. */
export async function getSettings(): Promise<Settings> {
  const row = await db.settings.get('main')
  return { ...DEFAULT_SETTINGS, ...row?.value }
}

export async function updateSettings(changes: Partial<Settings>): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const row = await db.settings.get('main')
    await db.settings.put({ id: 'main', value: { ...row?.value, ...changes } })
  })
}

/** Puts some settings back to their defaults. */
export async function resetSettings(keys: (keyof Settings)[]): Promise<void> {
  await db.settings.where('id').equals('main').modify((row) => {
    for (const key of keys) delete row.value[key]
  })
}
