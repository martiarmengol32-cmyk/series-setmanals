import { describe, expect, it } from 'vitest'
import { weeklySets } from '../src/lib/weeklySets'
import type { Elbow, Exercise, SetType, Workout } from '../src/types'

const exercise = (id: string, muscleIds: string[], extra: Partial<Exercise> = {}): Exercise => ({
  id, name: id, muscleIds, variable: false, origin: 'catalog', archived: false, ...extra,
})
const exercises = new Map(
  [
    exercise('rdl', ['erectors', 'hamstrings', 'glutes']),
    exercise('bench', ['chest']),
    exercise('row', [], { elbow: { open: 'upper-back', closed: 'lats' } }),
  ].map((e) => [e.id, e]),
)
let n = 0
const workout = (
  date: string,
  items: [string, Partial<Record<SetType, number>>, Elbow?][],
  extra: Partial<Workout> = {},
): Workout => ({
  id: `w${++n}`, date, title: 'Test', source: 'manual',
  entries: items.map(([exerciseId, sets, elbow], i) => ({ id: `e${n}-${i}`, exerciseId, sets, elbow: elbow ?? null })),
  ...extra,
})
const options = { weekStart: '2026-12-07', countFailure: true, countDropset: false }
const run = (workouts: Workout[], o = options) => weeklySets(workouts, exercises, o)
const total = (r: ReturnType<typeof run>, id: string) => r.byMuscle.get(id)?.total ?? 0

describe('weeklySets', () => {
  it('adds every set to each muscle of the exercise', () => {
    const r = run([workout('2026-12-08', [['rdl', { normal: 4 }]])])
    expect(['erectors', 'hamstrings', 'glutes'].map((m) => total(r, m))).toEqual([4, 4, 4])
  })
  it('counts Sunday in this week and the next Monday in a new one', () => {
    const list = [workout('2026-12-13', [['bench', { normal: 3 }]]), workout('2026-12-14', [['bench', { normal: 5 }]])]
    expect(total(run(list), 'chest')).toBe(3)
    expect(total(run(list, { ...options, weekStart: '2026-12-14' }), 'chest')).toBe(5)
  })
  it('sends rows to the muscle given by the elbow', () => {
    const open = run([workout('2026-12-08', [['row', { normal: 3 }, 'open']])])
    expect([total(open, 'upper-back'), total(open, 'lats')]).toEqual([3, 0])
    const closed = run([workout('2026-12-08', [['row', { normal: 3 }, 'closed']])])
    expect([total(closed, 'upper-back'), total(closed, 'lats')]).toEqual([0, 3])
  })
  it('accepts the same row twice with different elbows', () => {
    const r = run([workout('2026-12-08', [['row', { normal: 3 }, 'open'], ['row', { normal: 2 }, 'closed']])])
    expect([total(r, 'upper-back'), total(r, 'lats')]).toEqual([3, 2])
  })
  it('reports rows without an elbow as pending instead of hiding them', () => {
    const r = run([workout('2026-12-08', [['row', { normal: 7 }]])])
    expect(r.byMuscle.size).toBe(0)
    expect(r.pendingElbow.map((c) => c.sets)).toEqual([7])
  })
  it('never counts warm-ups, and counts other set types by option', () => {
    const list = [workout('2026-12-08', [['bench', { normal: 2, warmup: 3, failure: 1, dropset: 4 }]])]
    expect(total(run(list), 'chest')).toBe(3)
    expect(total(run(list, { ...options, countDropset: true }), 'chest')).toBe(7)
    expect(total(run(list, { ...options, countFailure: false }), 'chest')).toBe(2)
  })
  it('ignores replaced workouts and entries without a known exercise', () => {
    const r = run([
      workout('2026-12-08', [['bench', { normal: 4 }]], { supersededBy: 'other' }),
      workout('2026-12-08', [['deleted', { normal: 4 }]]),
    ])
    expect(r.byMuscle.size).toBe(0)
  })
  it('lists which exercise and day added the sets', () => {
    const r = run([workout('2026-12-09', [['bench', { normal: 4 }]])])
    expect(r.byMuscle.get('chest')?.contributions).toMatchObject([{ date: '2026-12-09', exerciseName: 'bench', sets: 4 }])
  })
})
