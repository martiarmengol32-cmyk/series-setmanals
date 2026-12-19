import type { Muscle } from '../types'
import { isBodyZone, type BodyZone } from './bodyShapes'

const DEFAULT_ZONES: Record<string, BodyZone> = {
  pectoral: 'chest',
  dorsals: 'lats',
  'esquena-alta-i-mitjana': 'upper-back',
  'trapezi-superior': 'traps',
  'deltoide-anterior': 'front-delts',
  'deltoide-lateral': 'side-delts',
  'deltoide-posterior': 'rear-delts',
  'biceps-braquial-i-braquial': 'biceps',
  triceps: 'triceps',
  avantbracos: 'forearms',
  'recte-abdominal': 'abs',
  oblics: 'obliques',
  'erectors-espinals': 'erectors',
  quadriceps: 'quads',
  isquiotibials: 'hamstrings',
  glutis: 'glutes',
  abductors: 'abductors',
  adductors: 'adductors',
  bessons: 'calves',
  soli: 'soleus',
}

/** Zone of the body map for a muscle. An empty bodyZone means the user took it off the map. */
export function zoneOf(muscle: Muscle): BodyZone | undefined {
  const zone = muscle.bodyZone ?? DEFAULT_ZONES[muscle.id]
  return isBodyZone(zone) ? zone : undefined
}

/** The row to show in each zone. If several muscles share one, the one with most sets wins. */
export function rowsByZone<T extends { muscle: Muscle }>(rows: T[], sets: (row: T) => number): Map<BodyZone, T> {
  const zones = new Map<BodyZone, T>()
  for (const row of rows) {
    const zone = zoneOf(row.muscle)
    if (!zone) continue
    const current = zones.get(zone)
    if (!current || sets(row) > sets(current)) zones.set(zone, row)
  }
  return zones
}
