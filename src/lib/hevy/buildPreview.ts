import type { Exercise, HevyMapEntry, SetType, WeightUnit } from '../../types'
import { toLookup } from './map'
import type { ParsedCsv, ParsedWorkout, RowError } from './parseCsv'

export interface TitleCount {
  title: string
  /** Sets in the whole file, warm-ups excluded. */
  sets: number
}

export interface ImportPreview {
  /** Only workouts that are not in the app yet. */
  workouts: ParsedWorkout[]
  alreadyImported: number
  repeatedInFile: number
  rowCount: number
  weightUnit: WeightUnit | null
  exerciseCount: number
  sets: Record<SetType, number>
  errors: RowError[]
  unknown: TitleCount[]
  review: TitleCount[]
  needElbow: TitleCount[]
  ignored: TitleCount[]
}

export function buildPreview(
  parsed: ParsedCsv,
  importedKeys: Set<string>,
  hevyMap: HevyMapEntry[],
  exercises: Map<string, Exercise>,
): ImportPreview {
  const lookup = toLookup(hevyMap)
  const workouts = parsed.workouts.filter((w) => !importedKeys.has(w.hevyKey))
  const sets: ImportPreview['sets'] = { normal: 0, failure: 0, dropset: 0, warmup: 0 }
  for (const entry of workouts.flatMap((w) => w.entries)) {
    for (const type of Object.keys(entry.sets) as SetType[]) sets[type] += entry.sets[type] ?? 0
  }

  const counts = new Map<string, number>()
  for (const { hevyTitle = '', sets: s } of parsed.workouts.flatMap((w) => w.entries)) {
    counts.set(hevyTitle, (counts.get(hevyTitle) ?? 0) + (s.normal ?? 0) + (s.failure ?? 0) + (s.dropset ?? 0))
  }

  const preview: ImportPreview = {
    workouts,
    alreadyImported: parsed.workouts.length - workouts.length,
    repeatedInFile: parsed.repeatedInFile,
    rowCount: parsed.rowCount,
    weightUnit: parsed.weightUnit,
    exerciseCount: counts.size,
    sets,
    errors: parsed.errors,
    unknown: [],
    review: [],
    needElbow: [],
    ignored: [],
  }
  const titles = [...counts].map(([title, n]) => ({ title, sets: n })).sort((a, b) => b.sets - a.sets)
  for (const item of titles) {
    const match = lookup(item.title)
    const exercise = match?.exerciseId ? exercises.get(match.exerciseId) : undefined
    if (match?.status === 'ignored' || match?.status === 'unmatched') preview.ignored.push(item)
    else if (!match || !exercise) preview.unknown.push(item)
    else if (match.status === 'review') preview.review.push(item)
    else if (exercise.elbow && !match.defaultElbow) preview.needElbow.push(item)
  }
  return preview
}
