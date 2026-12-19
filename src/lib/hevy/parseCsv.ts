import Papa from 'papaparse'
import type { SetType, WeightUnit, Workout } from '../../types'
import { parseHevyDate } from './parseDate'

type Row = Record<string, string>

export type ParsedWorkout = Pick<Workout, 'date' | 'startTime' | 'title' | 'entries'> & {
  hevyKey: string
  rawRows: Row[]
}

export interface RowError {
  /** Row number as a spreadsheet shows it: the header is row 1. */
  row: number
  reason: 'date' | 'setType' | 'exercise' | 'format'
  value: string
}

export interface ParsedCsv {
  workouts: ParsedWorkout[]
  errors: RowError[]
  missingColumns: string[]
  rowCount: number
  /** Extra copies of a workout found inside the same file. */
  repeatedInFile: number
  weightUnit: WeightUnit | null
}

const REQUIRED = ['title', 'start_time', 'exercise_title', 'set_type']
const SET_TYPES: Record<string, SetType> = {
  normal: 'normal',
  failure: 'failure',
  warmup: 'warmup',
  dropset: 'dropset',
  drop_set: 'dropset',
  'drop set': 'dropset',
}

/** Same title and start time means same workout. Titles are compared exactly as written. */
export const hevyKeyOf = (title: string, startTime: string): string => `${title}\n${startTime}`

/** If a workout is written several times in a row in the file, returns a single copy. */
function removeCopies(rows: Row[]): { rows: Row[]; copies: number } {
  const text = rows.map((row) => JSON.stringify(row))
  for (let size = 1; size <= rows.length / 2; size++) {
    if (rows.length % size === 0 && text.every((value, i) => value === text[i % size])) {
      // One identical set repeated is more likely two exercise blocks than a copied workout.
      if (size === 1) return { rows, copies: 0 }
      return { rows: rows.slice(0, size), copies: rows.length / size - 1 }
    }
  }
  return { rows, copies: 0 }
}

export function parseHevyCsv(text: string): ParsedCsv {
  // Hevy mixes \r\n and \n in one file. Left as is, the parser joins some rows and loses sets.
  const parsed = Papa.parse<Row>(text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (name) => name.trim().toLowerCase(),
  })
  const columns = parsed.meta.fields ?? []
  const result: ParsedCsv = {
    workouts: [],
    errors: [],
    missingColumns: REQUIRED.filter((name) => !columns.includes(name)),
    rowCount: parsed.data.length,
    repeatedInFile: 0,
    weightUnit: columns.includes('weight_kg') ? 'kg' : columns.includes('weight_lbs') ? 'lb' : null,
  }
  if (result.missingColumns.length > 0) return result

  const malformed = new Set(parsed.errors.map((error) => error.row))
  const groups = new Map<string, Row[]>()
  parsed.data.forEach((row, index) => {
    const fail = (reason: RowError['reason'], value = '') => result.errors.push({ row: index + 2, reason, value })
    if (malformed.has(index)) return fail('format')
    if (!parseHevyDate(row.start_time ?? '')) return fail('date', row.start_time)
    if (!row.exercise_title) return fail('exercise')
    if (!SET_TYPES[(row.set_type ?? '').toLowerCase()]) return fail('setType', row.set_type)
    const key = hevyKeyOf(row.title ?? '', row.start_time!)
    const group = groups.get(key)
    if (group) group.push(row)
    else groups.set(key, [row])
  })

  for (const [hevyKey, allRows] of groups) {
    const { rows, copies } = removeCopies(allRows)
    result.repeatedInFile += copies
    const start = parseHevyDate(rows[0]!.start_time!)!
    const entries = new Map<string, ParsedWorkout['entries'][number]>()
    for (const row of rows) {
      const hevyTitle = row.exercise_title!
      const type = SET_TYPES[row.set_type!.toLowerCase()]!
      const entry = entries.get(hevyTitle) ?? {
        id: `${hevyKey}\n${entries.size}`,
        hevyTitle,
        elbow: null,
        sets: {},
      }
      entry.sets[type] = (entry.sets[type] ?? 0) + 1
      entries.set(hevyTitle, entry)
    }
    result.workouts.push({
      hevyKey,
      title: rows[0]!.title ?? '',
      date: start.date,
      startTime: start.time,
      entries: [...entries.values()],
      rawRows: rows,
    })
  }
  return result
}
