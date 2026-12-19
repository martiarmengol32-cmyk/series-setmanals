import { describe, expect, it } from 'vitest'
import { planEffect, planToWorkout } from '../src/lib/plan'
import { suggest } from '../src/lib/suggestions'
import { exerciseUsage } from '../src/lib/usage'
import type { Exercise, Muscle, Plan, PlanItem, Workout } from '../src/types'

const exercise = (id: string, muscleIds: string[], extra: Partial<Exercise> = {}): Exercise => ({
  id, name: id, muscleIds, variable: false, origin: 'catalog', archived: false, ...extra,
})
const exercises = new Map(
  [
    exercise('bench', ['chest']),
    exercise('fly', ['chest']),
    exercise('old-press', ['chest'], { archived: true }),
    exercise('rdl', ['back', 'glutes']),
    exercise('thrust', ['glutes']),
    exercise('row', [], { elbow: { open: 'upper-back', closed: 'lats' } }),
  ].map((e) => [e.id, e]),
)
const item = (exerciseId: string, sets: number, elbow: PlanItem['elbow'] = null): PlanItem => ({ id: exerciseId + elbow, exerciseId, sets, elbow })
const plan = (...items: PlanItem[]): Plan => ({ id: 'p', date: '2026-12-19', status: 'draft', items })
const workout = (date: string, exerciseId: string, sets: number, elbow: PlanItem['elbow'] = null): Workout => ({
  id: date + exerciseId + elbow, date, title: '', source: 'manual', entries: [{ id: 'e', exerciseId, elbow, sets: { normal: sets } }],
})
const options = { weekStart: '2026-12-14', countFailure: true, countDropset: false }

describe('planEffect', () => {
  it('shows before and after for each muscle without changing the saved workouts', () => {
    const saved = [workout('2026-12-14', 'bench', 4)]
    const copy = structuredClone(saved)
    const effect = planEffect(saved, exercises, options, plan(item('bench', 6), item('rdl', 3)))
    expect(Object.fromEntries(effect)).toEqual({
      chest: { before: 4, after: 10 }, back: { before: 0, after: 3 }, glutes: { before: 0, after: 3 },
    })
    expect(saved).toEqual(copy)
  })
  it('handles the same row with both elbows, and ignores a row without one', () => {
    const effect = planEffect([], exercises, options, plan(item('row', 3, 'open'), item('row', 2, 'closed'), item('row', 5)))
    expect(Object.fromEntries(effect)).toEqual({ 'upper-back': { before: 0, after: 3 }, lats: { before: 0, after: 2 } })
  })
  it('becomes a real workout on the planned day', () => {
    expect(planToWorkout(plan(item('bench', 3)), 'T')).toMatchObject({ date: '2026-12-19', source: 'plan', planId: 'p', entries: [{ exerciseId: 'bench', sets: { normal: 3 } }] })
  })
})

describe('exerciseUsage', () => {
  it('counts workouts per exercise and elbow, and remembers the last elbow', () => {
    const usage = exerciseUsage([workout('2026-12-10', 'row', 3, 'closed'), workout('2026-12-01', 'row', 3, 'open'), workout('2026-12-02', 'bench', 3)])
    expect(usage.times('row', 'open')).toBe(1)
    expect(usage.times('bench', null)).toBe(1)
    expect(usage.lastElbow('row')).toBe('closed')
    expect(usage.lastElbow('bench')).toBeNull()
  })
})

describe('suggest', () => {
  const muscle = (id: string, priority = false): Muscle => ({ id, name: id, order: 0, priority, hidden: false, region: 'upper' })
  const base = {
    rows: [
      { muscle: muscle('chest'), total: 5 },
      { muscle: muscle('glutes', true), total: 5 },
      { muscle: muscle('back'), total: 9 },
      { muscle: muscle('lats'), total: 0 },
    ],
    targets: { normal: 8, priority: 13 },
    exercises,
    usage: exerciseUsage([workout('2026-12-01', 'fly', 3)]),
    planned: new Set<string>(),
    daysLeft: 2,
    includeZero: false,
    perMuscle: 2,
    preferDone: true,
  }
  it('lists started muscles below target, most missing first, and leaves out those at 0', () => {
    expect(suggest(base).map((s) => [s.muscle.id, s.missing, s.perDay])).toEqual([['glutes', 8, 4], ['chest', 3, 2]])
  })
  it('includes muscles at 0 only when asked', () => {
    expect(suggest({ ...base, includeZero: true }).map((s) => [s.muscle.id, s.missing])).toContainEqual(['lats', 8])
  })
  it('puts exercises already done first and never offers archived or planned ones', () => {
    const chest = (o = {}) => suggest({ ...base, ...o }).find((s) => s.muscle.id === 'chest')?.options.map((x) => x.exercise.id)
    expect(chest()).toEqual(['fly', 'bench'])
    expect(chest({ preferDone: false })).toEqual(['bench', 'fly'])
    expect(chest({ planned: new Set(['fly']) })).toEqual(['bench'])
    expect(chest({ perMuscle: 0 })).toEqual([])
  })
  it('prefers exercises focused on the muscle, and gives rows the right elbow', () => {
    expect(suggest(base)[0]?.options.map((o) => o.exercise.id)).toEqual(['thrust', 'rdl'])
    const lats = suggest({ ...base, includeZero: true }).find((s) => s.muscle.id === 'lats')
    expect(lats?.options).toMatchObject([{ exercise: { id: 'row' }, elbow: 'closed' }])
  })
})
