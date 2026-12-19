import { DEFAULT_SETTINGS, HISTORY_WEEKS } from '../config/defaults'
import { validateBands } from '../lib/bands'
import type { DeletedHevy, Exercise, HevyImport, HevyMapEntry, Muscle, Plan, Settings, Template, Workout } from '../types'
import { db, getSettings, seed } from './db'

const APP = 'series-setmanals'
/** 2 added templates and deleted Hevy workouts. */
const VERSION = 2

interface SettingsData {
  settings: Partial<Settings>
  muscles: Muscle[]
}
interface FullData extends SettingsData {
  exercises: Exercise[]
  workouts: Workout[]
  hevyMap: HevyMapEntry[]
  imports: HevyImport[]
  plans: Plan[]
  templates: Template[]
  deletedHevy: DeletedHevy[]
}
interface Header {
  app: string
  version: number
  exportedAt: string
}
export type Backup = Header & ({ kind: 'full'; data: FullData } | { kind: 'settings'; data: SettingsData })

export async function createBackup(kind: Backup['kind'], now = new Date()): Promise<Backup> {
  const header = { app: APP, version: VERSION, exportedAt: now.toISOString() }
  return db.transaction('r', db.tables, async () => {
    const base = { settings: await getSettings(), muscles: await db.muscles.toArray() }
    if (kind === 'settings') return { ...header, kind, data: base }
    return {
      ...header,
      kind,
      data: {
        ...base,
        exercises: await db.exercises.toArray(),
        workouts: await db.workouts.toArray(),
        hevyMap: await db.hevyMap.toArray(),
        imports: await db.imports.toArray(),
        plans: await db.plans.toArray(),
        templates: await db.templates.toArray(),
        deletedHevy: await db.deletedHevy.toArray(),
      },
    }
  })
}

type Row = Record<string, unknown>
const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown) => typeof value === 'string' && value !== ''
const isDay = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

const ROW_CHECKS: Record<Exclude<keyof FullData, 'settings'>, (row: Row) => boolean> = {
  muscles: (r) => text(r.id) && text(r.name) && typeof r.order === 'number',
  exercises: (r) => text(r.id) && text(r.name) && Array.isArray(r.muscleIds),
  workouts: (r) => text(r.id) && isDay(r.date) && Array.isArray(r.entries) && r.entries.every((e) => isRow(e) && isRow(e.sets)),
  hevyMap: (r) => text(r.hevyTitle) && text(r.status),
  imports: (r) => text(r.id) && text(r.importedAt),
  plans: (r) => text(r.id) && isDay(r.date) && Array.isArray(r.items),
  templates: (r) => text(r.id) && text(r.name) && Array.isArray(r.items),
  deletedHevy: (r) => text(r.hevyKey),
}

/** Keeps the known settings whose type is right. The rest fall back to their defaults. */
function cleanSettings(raw: Row): Partial<Settings> {
  const valid = Object.entries(DEFAULT_SETTINGS).flatMap(([key, fallback]) => {
    const value = raw[key]
    const ok = key === 'lastBackupAt' ? value === null || text(value) : typeof value === typeof fallback && value !== null
    return ok ? [[key, value]] : []
  })
  const settings = Object.fromEntries(valid) as Partial<Settings>
  if (settings.bands && (!Array.isArray(settings.bands) || validateBands(settings.bands).length > 0)) {
    throw new Error('Invalid bands')
  }
  if (settings.historyWeeks && !HISTORY_WEEKS.includes(settings.historyWeeks)) delete settings.historyWeeks
  const { targets } = settings
  if (targets && (typeof targets.normal !== 'number' || typeof targets.priority !== 'number')) throw new Error('Invalid targets')
  return settings
}

/** Reads and checks a backup file. Throws if it is not one, or if any part is damaged. */
export function parseBackup(content: string): Backup {
  const raw: unknown = JSON.parse(content)
  if (!isRow(raw) || raw.app !== APP || !isRow(raw.data)) throw new Error('Not a backup')
  if (typeof raw.version !== 'number' || raw.version > VERSION) throw new Error('Unknown version')
  if (raw.kind !== 'full' && raw.kind !== 'settings') throw new Error('Unknown kind')
  if (!isRow(raw.data.settings)) throw new Error('Missing settings')

  if (raw.version < 2) raw.data = { ...raw.data, templates: [], deletedHevy: [] }
  const data = raw.data as Row

  const names = raw.kind === 'full' ? (Object.keys(ROW_CHECKS) as (keyof typeof ROW_CHECKS)[]) : (['muscles'] as const)
  for (const name of names) {
    const rows = data[name]
    if (!Array.isArray(rows) || !rows.every((row) => isRow(row) && ROW_CHECKS[name](row))) throw new Error(`Damaged ${name}`)
  }
  return { ...raw, data: { ...data, settings: cleanSettings(data.settings as Row) } } as unknown as Backup
}

/** Replaces the current data with the backup. All or nothing. */
export async function applyBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const { lastBackupAt } = await getSettings()
    const settings = backup.kind === 'settings' ? { ...backup.data.settings, lastBackupAt } : backup.data.settings
    if (backup.kind === 'full') {
      const { exercises, workouts, hevyMap, imports, plans, templates, deletedHevy } = backup.data
      await Promise.all(db.tables.map((table) => table.clear()))
      await db.exercises.bulkAdd(exercises)
      await db.workouts.bulkAdd(workouts)
      await db.hevyMap.bulkAdd(hevyMap)
      await db.imports.bulkAdd(imports)
      await db.plans.bulkAdd(plans)
      await db.templates.bulkAdd(templates)
      await db.deletedHevy.bulkAdd(deletedHevy)
    }
    await db.muscles.clear()
    await db.muscles.bulkAdd(backup.data.muscles)
    await db.settings.put({ id: 'main', value: settings })
  })
}

/** Removes workouts, imports and past plans. The catalogue, the map, the templates and the current draft stay. */
export async function deleteAllWorkouts(): Promise<void> {
  await db.transaction('rw', db.workouts, db.imports, db.plans, db.deletedHevy, async () => {
    await db.workouts.clear()
    await db.imports.clear()
    await db.deletedHevy.clear()
    await db.plans.where('status').notEqual('draft').delete()
  })
}

/** Leaves the app as if it had just been installed. */
export async function deleteEverything(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()))
    await seed()
  })
}
