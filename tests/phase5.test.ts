import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../src/config/defaults'
import { applyBackup, createBackup, deleteAllWorkouts, deleteEverything, parseBackup } from '../src/db/backup'
import { deleteExercise } from '../src/db/catalog'
import { db } from '../src/db/db'
import { importWorkouts } from '../src/db/hevyImports'
import { addPlanItem, completePlan, draftPlan, reopenPlan } from '../src/db/plans'
import { applyTemplate, newTemplate, saveTemplate } from '../src/db/templates'
import { deleteWorkout, forgetDeletedHevy, newWorkout, saveWorkout } from '../src/db/workouts'
import { parseHevyCsv } from '../src/lib/hevy/parseCsv'
import { thresholdsUpTo, weeklyHistory } from '../src/lib/history'
import type { Exercise, Workout } from '../src/types'

const TODAY = '2026-12-19'
const parsed = parseHevyCsv(readFileSync(new URL('./fixtures/repeated-workout.csv', import.meta.url), 'utf8')).workouts
const manual = (date: string, exerciseId: string, sets: number, extra: Partial<Workout> = {}): Workout => ({
  id: `${date}-${exerciseId}`, date, title: 'x', source: 'manual',
  entries: [{ id: '1', exerciseId, elbow: null, sets: { normal: sets } }], ...extra,
})

describe('history', () => {
  const bench: Exercise = { id: 'bench', name: 'bench', muscleIds: ['chest'], variable: false, origin: 'own', archived: false }
  const options = { weekStart: '2026-12-14', countFailure: true, countDropset: false }
  const run = (workouts: Workout[], weeks: number) =>
    weeklyHistory(workouts, new Map([['bench', bench]]), options, weeks).map((w) => [w.weekStart, w.totals.get('chest') ?? 0])

  it('lists the last weeks in order, with a real 0 for a week off', () => {
    expect(run([manual('2026-11-20', 'bench', 9), manual('2026-12-06', 'bench', 4), manual('2026-12-14', 'bench', 2)], 4)).toEqual([
      ['2026-11-23', 0], ['2026-11-30', 4], ['2026-12-07', 0], ['2026-12-14', 2],
    ])
  })
  it('leaves out weeks before the first workout, and is empty without workouts', () => {
    expect(run([manual('2026-12-08', 'bench', 4)], 12)).toEqual([['2026-12-07', 4], ['2026-12-14', 0]])
    expect(run([], 12)).toEqual([])
  })
  it('picks the thresholds reached and the next one', () => {
    const { bands } = DEFAULT_SETTINGS
    expect(thresholdsUpTo(bands, 0)).toEqual([6])
    expect(thresholdsUpTo(bands, 8)).toEqual([6, 8, 13])
    expect(thresholdsUpTo(bands, 40)).toEqual([6, 8, 13, 23])
  })
})

describe('with a database', () => {
  let plain: Exercise
  let row: Exercise
  beforeEach(async () => {
    await db.delete()
    await db.open()
    const all = await db.exercises.toArray()
    plain = all.find((e) => !e.elbow)!
    row = all.find((e) => e.elbow)!
  })

  it('validates and saves a manual workout', async () => {
    const draft = newWorkout(TODAY, 'Gimnàs')
    const entry = (exercise: Exercise, sets: number) => ({ id: exercise.id, exerciseId: exercise.id, elbow: null, sets: { normal: sets } })
    expect(await saveWorkout({ ...draft, date: '' }, TODAY)).toBe('date')
    expect(await saveWorkout({ ...draft, date: '2026-12-20' }, TODAY)).toBe('future')
    expect(await saveWorkout({ ...draft, entries: [entry(plain, 0)] }, TODAY)).toBe('empty')
    expect(await saveWorkout({ ...draft, entries: [entry(row, 3)] }, TODAY)).toBe('elbow')
    expect(await db.workouts.count()).toBe(0)
    expect(await saveWorkout({ ...draft, entries: [entry(plain, 3), entry(row, 0)] }, TODAY)).toBeNull()
    expect((await db.workouts.get(draft.id))?.entries).toEqual([entry(plain, 3)])
  })

  it('keeps edits of a Hevy workout, and does not bring back a deleted one', async () => {
    await importWorkouts('a.csv', parsed)
    const total = await db.workouts.count()
    const [first, second] = await db.workouts.toArray()
    await saveWorkout({ ...first!, title: 'Canviat' }, '2030-01-01')
    await importWorkouts('b.csv', parsed)
    expect((await db.workouts.get(first!.id))?.title).toBe('Canviat')

    await deleteWorkout(first!.id)
    expect(await importWorkouts('c.csv', parsed)).toBe(0)
    expect(await db.workouts.count()).toBe(total - 1)
    expect((await db.imports.toArray()).map((i) => i.workoutCount)).toEqual(total > 1 ? [total - 1] : [])
    if (second) expect(await db.workouts.get(second.id)).toBeDefined()

    await forgetDeletedHevy()
    expect(await importWorkouts('d.csv', parsed)).toBe(1)
  })

  it('brings every workout back after deleting them all', async () => {
    await importWorkouts('a.csv', parsed)
    const total = await db.workouts.count()
    await deleteWorkout((await db.workouts.toCollection().first())!.id)
    await deleteAllWorkouts()
    expect(await importWorkouts('b.csv', parsed)).toBe(total)
  })

  it('makes a replaced plan count again when its Hevy workout is deleted', async () => {
    const { date } = parsed[0]!
    await addPlanItem(date, { exerciseId: plain.id, sets: 3, elbow: null })
    const plan = (await draftPlan())!
    await completePlan(plan.id, 'Pla')
    await importWorkouts('a.csv', parsed)
    const done = () => db.workouts.get(`workout-${plan.id}`)
    const replacedBy = (await done())?.supersededBy
    expect(replacedBy).toBeDefined()
    await deleteWorkout(replacedBy!)
    expect((await done())?.supersededBy).toBeUndefined()
  })

  it('keeps the changes of a finished plan when it is reopened', async () => {
    await addPlanItem(TODAY, { exerciseId: plain.id, sets: 3, elbow: null })
    const plan = (await draftPlan())!
    await completePlan(plan.id, 'Pla')
    const workout = (await db.workouts.get(`workout-${plan.id}`))!
    await saveWorkout({ ...workout, entries: [{ ...workout.entries[0]!, sets: { normal: 5 } }] }, TODAY)
    await reopenPlan(plan.id)
    expect((await draftPlan())?.items[0]?.sets).toBe(5)
  })

  it('saves templates and adds them to the plan without touching what was there', async () => {
    const items = [{ id: '7', exerciseId: plain.id, sets: 4, elbow: null }, { id: '8', exerciseId: row.id, sets: 3, elbow: 'open' as const }]
    expect(await saveTemplate(newTemplate(' ', items))).toBe('name')
    expect(await saveTemplate(newTemplate('Torso', []))).toBe('empty')
    const template = newTemplate('Torso A', items)
    expect(await saveTemplate(template)).toBeNull()
    expect(await saveTemplate({ ...template, id: 'other', name: 'torso a' })).toBe('duplicate')

    await addPlanItem(TODAY, { exerciseId: plain.id, sets: 2, elbow: null })
    await applyTemplate(TODAY, template)
    expect((await draftPlan())?.items.map((i) => [i.id, i.sets, i.elbow])).toEqual([['1', 2, null], ['2', 4, null], ['3', 3, 'open']])
    expect(await db.templates.get(template.id)).toEqual(template)
  })

  it('does not delete an exercise that a template uses', async () => {
    await saveTemplate(newTemplate('A', [{ id: '1', exerciseId: plain.id, sets: 3, elbow: null }]))
    expect(await deleteExercise(plain.id)).toBe(false)
  })

  it('includes templates and deleted workouts in backups, and still reads version 1', async () => {
    await saveTemplate(newTemplate('A', [{ id: '1', exerciseId: plain.id, sets: 3, elbow: null }]))
    await importWorkouts('a.csv', parsed)
    await deleteWorkout((await db.workouts.toCollection().first())!.id)
    const file = JSON.stringify(await createBackup('full'))
    await deleteEverything()
    expect(await db.templates.count()).toBe(0)
    await applyBackup(parseBackup(file))
    expect([await db.templates.count(), await db.deletedHevy.count()]).toEqual([1, 1])

    const old = JSON.parse(file)
    old.version = 1
    delete old.data.templates
    delete old.data.deletedHevy
    old.data.settings.historyWeeks = 1e9
    await applyBackup(parseBackup(JSON.stringify(old)))
    expect(await db.templates.count()).toBe(0)
    expect((await db.settings.get('main'))?.value.historyWeeks).toBeUndefined()
  })
})
