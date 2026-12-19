import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../src/config/defaults'
import { db, getSettings, updateSettings } from '../src/db/db'
import { deleteImport, importWorkouts, setEntryElbow } from '../src/db/hevyImports'
import { addPlanItem, completePlan, draftPlan, reopenPlan, updatePlanItem } from '../src/db/plans'
import { buildExercises, buildMuscles } from '../src/db/seed'
import { parseHevyCsv } from '../src/lib/hevy/parseCsv'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('seed', () => {
  it('loads the whole catalogue with unique ids and known muscles', () => {
    const muscles = new Set(buildMuscles().map((m) => m.id))
    const exercises = buildExercises()
    expect(muscles.size).toBe(20)
    expect(new Set(exercises.map((e) => e.id)).size).toBe(339)
    expect(exercises.filter((e) => e.elbow)).toHaveLength(15)
    for (const e of exercises) {
      const used = e.elbow ? [e.elbow.open, e.elbow.closed] : e.muscleIds
      expect(used.length, e.name).toBeGreaterThan(0)
      expect(used.every((id) => muscles.has(id)), e.name).toBe(true)
    }
  })
  it('fills the database the first time only', async () => {
    expect([await db.muscles.count(), await db.exercises.count()]).toEqual([20, 339])
    await db.muscles.update('pectoral', { priority: true })
    db.close()
    await db.open()
    expect((await db.muscles.get('pectoral'))?.priority).toBe(true)
  })
})

describe('settings', () => {
  it('falls back to defaults for keys that were never saved', async () => {
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS)
    await updateSettings({ sort: 'region' })
    await updateSettings({ maxSets: 20 })
    expect(await getSettings()).toEqual({ ...DEFAULT_SETTINGS, sort: 'region', maxSets: 20 })
  })
})

const parsed = parseHevyCsv(readFileSync(new URL('./fixtures/repeated-workout.csv', import.meta.url), 'utf8')).workouts

describe('Hevy imports', () => {
  it('maps every title to an exercise that exists', async () => {
    const ids = (await db.hevyMap.toArray()).flatMap((e) => e.exerciseId ?? [])
    expect((await db.exercises.bulkGet(ids)).every(Boolean)).toBe(true)
    expect(await db.hevyMap.count()).toBe(59)
  })
  it('does not duplicate workouts when the same file is imported again', async () => {
    expect(await importWorkouts('a.csv', parsed)).toBe(2)
    expect(await importWorkouts('a.csv', parsed)).toBe(0)
    expect([await db.workouts.count(), await db.imports.count()]).toEqual([2, 1])
  })
  it('deletes a whole import, which can then be imported again', async () => {
    await importWorkouts('a.csv', parsed)
    await db.workouts.add({ id: 'mine', date: '2026-12-19', title: 'Mine', source: 'manual', entries: [] })
    await deleteImport((await db.imports.toCollection().first())!.id)
    expect((await db.workouts.toArray()).map((w) => w.id)).toEqual(['mine'])
    expect(await importWorkouts('a.csv', parsed)).toBe(2)
  })
  it('applies the default elbow to new and pending rows, but keeps chosen ones', async () => {
    const row = (title: string) =>
      parseHevyCsv(`title,start_time,exercise_title,set_type\n${title},"14 Dec 2026, 10:00",T Bar Row,normal`).workouts
    const elbowOf = async (title: string) => (await db.workouts.filter((w) => w.title === title).first())?.entries[0]?.elbow
    await importWorkouts('a.csv', row('A'))
    await importWorkouts('b.csv', row('B'))
    const b = (await db.workouts.filter((w) => w.title === 'B').first())!
    await setEntryElbow(b.id, b.entries[0]!.id, 'open')
    expect([await elbowOf('A'), await elbowOf('B')]).toEqual([null, 'open'])
    await db.hevyMap.update('T Bar Row', { defaultElbow: 'closed' })
    await importWorkouts('c.csv', row('C'))
    expect([await elbowOf('A'), await elbowOf('B'), await elbowOf('C')]).toEqual(['closed', 'open', 'closed'])
  })
})

describe('plans', () => {
  const DAY = '2026-12-07' // same day as the workout "Upper" of the fixture
  const bench = { exerciseId: 'press-banca-amb-barra', sets: 3, elbow: null }
  const active = async () => (await db.workouts.toArray()).filter((w) => !w.supersededBy).map((w) => w.source)

  it('keeps one draft and saves every change', async () => {
    await addPlanItem(DAY, bench)
    await addPlanItem(DAY, { ...bench, sets: 2 })
    const plan = (await draftPlan())!
    await Promise.all([1, 2].map(() => updatePlanItem(plan.id, plan.items[0]!.id, (i) => ({ ...i, sets: i.sets + 1 }))))
    expect((await draftPlan())?.items.map((i) => i.sets)).toEqual([5, 2])
    expect(await db.plans.count()).toBe(1)
  })
  it('counts as a workout once done, and can be reopened', async () => {
    await addPlanItem(DAY, bench)
    const { id } = (await draftPlan())!
    await completePlan(id, 'Pla')
    expect([await active(), await draftPlan()]).toEqual([['plan'], undefined])
    await reopenPlan(id)
    expect([await active(), (await draftPlan())?.id]).toEqual([[], id])
  })
  it('refuses to finish a plan with a row without an elbow', async () => {
    await addPlanItem(DAY, { exerciseId: 'rem-pendlay', sets: 3, elbow: null })
    await expect(completePlan((await draftPlan())!.id, 'Pla')).rejects.toThrow()
    expect(await db.workouts.count()).toBe(0)
  })
  it('closes the draft of the same day when the Hevy workout arrives', async () => {
    await addPlanItem(DAY, bench)
    await importWorkouts('a.csv', parsed)
    expect((await db.plans.toArray()).map((p) => p.status)).toEqual(['closed'])
  })
  it('leaves other days alone, and respects the setting', async () => {
    await addPlanItem('2026-12-08', bench)
    await importWorkouts('a.csv', parsed)
    expect(await draftPlan()).toBeDefined()
    await deleteImport((await db.imports.toCollection().first())!.id)
    await db.plans.clear()
    await updateSettings({ autoClosePlan: false })
    await addPlanItem(DAY, bench)
    await importWorkouts('a.csv', parsed)
    expect(await draftPlan()).toBeDefined()
  })
  it('replaces a finished plan by the Hevy workout, and brings it back if the import is deleted', async () => {
    await addPlanItem(DAY, bench)
    await completePlan((await draftPlan())!.id, 'Pla')
    await importWorkouts('a.csv', parsed)
    expect(await active()).toEqual(['hevy', 'hevy'])
    await deleteImport((await db.imports.toCollection().first())!.id)
    expect(await active()).toEqual(['plan'])
  })
})

describe('upgrade from phase 1', () => {
  it('adds the Hevy map, removes sample workouts and keeps the stars', async () => {
    await db.delete()
    const old = new Dexie('series-setmanals')
    old.version(1).stores({
      muscles: 'id, order', exercises: 'id, name, *muscleIds',
      workouts: 'id, date, source, &hevyKey, importId', settings: 'id',
    })
    await old.table('muscles').add({ id: 'pectoral', priority: true, order: 0 })
    await old.table('workouts').bulkAdd([{ id: 's', source: 'sample' }, { id: 'm', source: 'manual' }])
    old.close()
    await db.open()
    expect(await db.hevyMap.count()).toBe(59)
    expect((await db.workouts.toArray()).map((w) => w.id)).toEqual(['m'])
    expect((await db.muscles.get('pectoral'))?.priority).toBe(true)
  })
})
