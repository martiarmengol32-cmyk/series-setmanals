import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildExercises, buildHevyMap } from '../src/db/seed'
import { buildPreview } from '../src/lib/hevy/buildPreview'
import { parseHevyCsv } from '../src/lib/hevy/parseCsv'
import { parseHevyDate } from '../src/lib/hevy/parseDate'

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url)
const HEADER = 'title,start_time,exercise_title,set_index,set_type,weight_kg,reps'
const csv = (...rows: string[]) => [HEADER, ...rows].join('\r\n')
const exercises = new Map(buildExercises().map((e) => [e.id, e]))
const hevyMap = buildHevyMap()
const preview = (text: string, existing = new Set<string>()) => buildPreview(parseHevyCsv(text), existing, hevyMap, exercises)

describe('parseHevyDate', () => {
  it('reads the Hevy format as local time', () => {
    expect(parseHevyDate('14 Dec 2026, 21:41')).toEqual({ date: '2026-12-14', time: '21:41' })
    expect(parseHevyDate('3 Jan 2027, 7:05')).toEqual({ date: '2027-01-03', time: '07:05' })
  })
  it('reads ISO without shifting the time', () => {
    expect(parseHevyDate('2026-12-14T23:41:00Z')).toEqual({ date: '2026-12-14', time: '23:41' })
    expect(parseHevyDate('2026-12-14 06:30')).toEqual({ date: '2026-12-14', time: '06:30' })
  })
  it('rejects what it cannot read', () => {
    for (const bad of ['', 'ahir', '31 Feb 2026, 10:00', '14 Des 2026, 21:41', '14 Dec 2026, 25:00', '12/14/2026']) {
      expect(parseHevyDate(bad), bad).toBeNull()
    }
  })
})

describe('parseHevyCsv', () => {
  it('finds columns by name, in any order and with a BOM', () => {
    const r = parseHevyCsv('\ufeffset_type,exercise_title,start_time,title\nnormal,Pull Up,"14 Dec 2026, 21:41",A')
    expect(r.workouts).toMatchObject([{ title: 'A', date: '2026-12-14', entries: [{ hevyTitle: 'Pull Up', sets: { normal: 1 } }] }])
  })
  it('reads files that mix line endings without losing rows', () => {
    const at = '"14 Dec 2026, 21:41"'
    const r = parseHevyCsv(`"title","start_time","exercise_title","set_type"\r\n"A",${at},"Pull Up","normal"\n"A",${at},"Pull Up","normal"\r\n"A",${at},"Pull Up","normal"\r\n`)
    expect([r.rowCount, r.errors.length, r.workouts[0]?.entries[0]?.sets.normal]).toEqual([3, 0, 3])
  })
  it('reports rows with too many or too few columns', () => {
    const r = parseHevyCsv(csv('A,"14 Dec 2026, 21:41",Pull Up,0,normal,,5,extra', 'A,"14 Dec 2026, 21:41"'))
    expect(r.errors).toMatchObject([{ row: 2, reason: 'format' }, { row: 3, reason: 'format' }])
  })
  it('rejects files that are not a Hevy export', () => {
    expect(parseHevyCsv('a,b\n1,2').missingColumns).toContain('exercise_title')
    expect(parseHevyCsv('').missingColumns.length).toBeGreaterThan(0)
  })
  it('reports unreadable rows with their row number instead of guessing', () => {
    const r = parseHevyCsv(csv('A,nope,Pull Up,0,normal,,5', 'A,"14 Dec 2026, 21:41",Pull Up,0,mystery,,5', 'A,"14 Dec 2026, 21:41",Pull Up,1,normal,,5'))
    expect(r.errors).toMatchObject([
      { row: 2, reason: 'date', value: 'nope' },
      { row: 3, reason: 'setType', value: 'mystery' },
    ])
    expect(r.workouts[0]?.entries[0]?.sets).toEqual({ normal: 1 })
  })
  it('keeps titles untouched and separates them exactly', () => {
    const r = parseHevyCsv(csv('A  💪,"14 Dec 2026, 21:41",Pull Up,0,normal,,5', 'A 💪,"14 Dec 2026, 21:41",Pull Up,0,normal,,5'))
    expect(r.workouts.map((w) => w.title)).toEqual(['A  💪', 'A 💪'])
  })
  it('counts a workout repeated inside the file once', () => {
    const r = parseHevyCsv(readFileSync(fixture('repeated-workout.csv'), 'utf8'))
    expect(r.repeatedInFile).toBe(1)
    expect(r.workouts).toHaveLength(2)
    expect(r.workouts[0]?.entries[0]?.sets).toEqual({ warmup: 1, normal: 2 })
  })
})

describe('buildPreview', () => {
  it('asks about unknown exercises, approximate matches and rows without an elbow', () => {
    const at = '"14 Dec 2026, 21:41"'
    const p = preview(csv(`A,${at},Nou exercici,0,normal,,5`, `A,${at},DL barra hexagonal,0,normal,,5`, `A,${at},T Bar Row,0,normal,,5`,
      `A,${at},Warm Up,0,normal,,5`, `A,${at},tibial,0,normal,,5`, `A,${at},bench press (barbell),0,normal,,5`))
    expect(p.unknown.map((q) => q.title)).toEqual(['Nou exercici'])
    expect(p.review.map((q) => q.title)).toEqual(['DL barra hexagonal'])
    expect(p.needElbow.map((q) => q.title)).toEqual(['T Bar Row'])
    expect(p.ignored.map((q) => q.title).sort()).toEqual(['Warm Up', 'tibial'])
  })
  it('leaves out workouts that were already imported', () => {
    const text = readFileSync(fixture('repeated-workout.csv'), 'utf8')
    const first = preview(text)
    const again = preview(text, new Set(first.workouts.map((w) => w.hevyKey)))
    expect([first.workouts.length, again.workouts.length, again.alreadyImported]).toEqual([2, 0, 2])
  })
})
