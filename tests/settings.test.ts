import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../src/config/defaults'
import { applyBackup, createBackup, deleteAllWorkouts, deleteEverything, parseBackup } from '../src/db/backup'
import { archiveExercise, deleteExercise, exerciseUses, restoreCatalog, saveExercise } from '../src/db/catalog'
import { db, getSettings, resetSettings, updateSettings } from '../src/db/db'
import { applyElbowToImported, importWorkouts, saveHevyMatch } from '../src/db/hevyImports'
import { reorderMuscles, restoreMuscles } from '../src/db/muscles'
import { addPlanItem } from '../src/db/plans'
import { addBand, removeBand, swapBandStyle, validateBands } from '../src/lib/bands'
import { parseHevyCsv } from '../src/lib/hevy/parseCsv'
import type { Exercise } from '../src/types'

const parsed = parseHevyCsv(readFileSync(new URL('./fixtures/repeated-workout.csv', import.meta.url), 'utf8'))
const own = (extra: Partial<Exercise> = {}): Exercise => ({
  id: 'own-1', name: 'Tibial', muscleIds: ['soli'], variable: false, origin: 'own', archived: false, ...extra,
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('band editing', () => {
  const { bands } = DEFAULT_SETTINGS
  it('stays valid after adding and removing any band', () => {
    expect(validateBands(addBand(bands, 'new'))).toEqual([])
    expect(addBand(bands, 'new')).toHaveLength(6)
    for (const { id } of bands) expect(validateBands(removeBand(bands, id)), id).toEqual([])
  })
  it('moves colour and label but keeps the ranges', () => {
    const moved = swapBandStyle(bands, 2, 3)
    expect(moved.map((b) => [b.min, b.max])).toEqual(bands.map((b) => [b.min, b.max]))
    expect([moved[2]?.label, moved[3]?.label]).toEqual(['prioritari', ''])
    expect(swapBandStyle(bands, 0, -1)).toEqual(bands)
  })
})

describe('settings blocks', () => {
  it('restores only the keys of one block', async () => {
    await updateSettings({ maxSets: 30, theme: 'light' })
    await resetSettings(['maxSets'])
    expect(await getSettings()).toEqual({ ...DEFAULT_SETTINGS, theme: 'light' })
  })
})

describe('muscles', () => {
  it('reorders, and restores names and order but keeps custom targets', async () => {
    const ids = (await db.muscles.orderBy('order').primaryKeys()) as string[]
    await reorderMuscles([...ids].reverse())
    await db.muscles.update('soli', { name: 'Panxell', hidden: true, customTarget: 6 })
    expect((await db.muscles.orderBy('order').first())?.id).toBe('soli')
    await restoreMuscles()
    expect(await db.muscles.get('soli')).toMatchObject({ name: 'Soli', hidden: false, order: 19, customTarget: 6 })
  })
})

describe('catalogue', () => {
  it('rejects blank or repeated names and exercises without muscles', async () => {
    expect(await saveExercise(own({ name: '  ' }))).toBe('name')
    expect(await saveExercise(own({ name: 'PEC DECK' }))).toBe('duplicate')
    expect(await saveExercise(own({ muscleIds: [] }))).toBe('muscles')
    expect(await saveExercise(own({ muscleIds: [], elbow: { open: 'dorsals', closed: '' } }))).toBe('muscles')
    expect(await saveExercise(own())).toBeNull()
    expect(await saveExercise(own({ variable: true }))).toBeNull()
  })
  it('deletes unused exercises, and only archives the ones with workouts or in the plan', async () => {
    await importWorkouts('a.csv', parsed.workouts)
    expect(await exerciseUses('press-banca-amb-barra')).toBe(1)
    expect(await deleteExercise('press-banca-amb-barra')).toBe(false)
    await addPlanItem('2026-12-19', { exerciseId: 'pec-deck', sets: 3, elbow: null })
    expect(await deleteExercise('pec-deck')).toBe(false)
    await archiveExercise('press-banca-amb-barra', true)
    expect((await db.exercises.get('press-banca-amb-barra'))?.archived).toBe(true)
    await saveExercise(own())
    expect(await deleteExercise('own-1')).toBe(true)
  })
  it('forgets Hevy matches of a deleted exercise, so they are asked again', async () => {
    expect(await deleteExercise('chest-press')).toBe(true)
    expect(await db.hevyMap.get('Chest Press (Machine)')).toBeUndefined()
  })
  it('restores the original catalogue without touching own exercises', async () => {
    await saveExercise(own())
    await db.exercises.update('pec-deck', { name: 'X', archived: true })
    await db.exercises.delete('plank')
    await restoreCatalog()
    expect(await db.exercises.get('pec-deck')).toMatchObject({ name: 'Pec deck', archived: false })
    expect(await db.exercises.count()).toBe(340)
  })
})

describe('default elbow', () => {
  it('can overwrite the elbow of workouts already imported', async () => {
    const row = parseHevyCsv('title,start_time,exercise_title,set_type\nA,"14 Dec 2026, 10:00",T Bar Row,normal').workouts
    await saveHevyMatch({ hevyTitle: 'T Bar Row', exerciseId: 'rem-amb-barra-t', status: 'ok', defaultElbow: 'open' })
    await importWorkouts('a.csv', row)
    expect(await applyElbowToImported('T Bar Row', 'closed')).toBe(1)
    expect((await db.workouts.toCollection().first())?.entries[0]?.elbow).toBe('closed')
  })
})

describe('backup', () => {
  const fill = async () => {
    await importWorkouts('a.csv', parsed.workouts)
    await saveExercise(own())
    await updateSettings({ maxSets: 25 })
    await db.muscles.update('pectoral', { priority: true })
    await addPlanItem('2026-12-19', { exerciseId: 'pec-deck', sets: 3, elbow: null })
  }
  const dump = async () => ({
    settings: await getSettings(),
    tables: await Promise.all(db.tables.filter((t) => t.name !== 'settings').map((t) => t.toArray())),
  })

  it('brings everything back on an empty app', async () => {
    await fill()
    const before = await dump()
    const text = JSON.stringify(await createBackup('full'))
    await deleteEverything()
    expect([await db.workouts.count(), await db.exercises.count(), (await getSettings()).maxSets]).toEqual([0, 339, 22])
    await applyBackup(parseBackup(text))
    expect(await dump()).toEqual(before)
  })
  it('restores only the settings and leaves workouts and exercises alone', async () => {
    await fill()
    const text = JSON.stringify(await createBackup('settings'))
    expect(text).not.toContain('Bench Press')
    await updateSettings({ maxSets: 10 })
    await applyBackup(parseBackup(text))
    expect([(await getSettings()).maxSets, await db.workouts.count(), await db.exercises.count()]).toEqual([25, 2, 340])
  })
  it('rejects other files and damaged data without changing anything', async () => {
    await fill()
    const good = await createBackup('full')
    const bad = [
      'not json', '{}', '[]', JSON.stringify({ ...good, app: 'other' }), JSON.stringify({ ...good, version: 99 }),
      JSON.stringify({ ...good, data: { ...good.data, workouts: [{ id: 'x' }] } }),
      JSON.stringify({ ...good, data: { ...good.data, exercises: undefined } }),
      JSON.stringify({ ...good, data: { ...good.data, settings: { bands: [] } } }),
    ]
    for (const text of bad) expect(() => parseBackup(text), text.slice(0, 40)).toThrow()
    expect(await db.workouts.count()).toBe(2)
  })
  it('deletes workouts but keeps the catalogue, the map and the draft', async () => {
    await fill()
    await deleteAllWorkouts()
    expect([await db.workouts.count(), await db.imports.count(), await db.plans.count(), await db.exercises.count()]).toEqual([0, 0, 1, 340])
  })
})

it('detects the weight unit of the file', () => {
  expect(parsed.weightUnit).toBe('lb')
  expect(parseHevyCsv('title,start_time,exercise_title,set_type,weight_kg').weightUnit).toBe('kg')
  expect(parseHevyCsv('title,start_time,exercise_title,set_type').weightUnit).toBeNull()
})
