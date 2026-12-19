import type { Settings } from '../types'

// Initial values only. Screens always read the current ones from the database.
export const DEFAULT_SETTINGS: Settings = {
  bands: [
    { id: 'low', min: 1, max: 5, color: '#ff5d52', label: '' },
    { id: 'near', min: 6, max: 7, color: '#ffa033', label: '' },
    { id: 'good', min: 8, max: 12, color: '#3fae6a', label: '' },
    { id: 'priority', min: 13, max: 22, color: '#5dfc8d', label: 'prioritari' },
    { id: 'excess', min: 23, max: null, color: '#ff5d52', label: '' },
  ],
  targets: { normal: 8, priority: 13 },
  maxSets: 22,
  firstWeekday: 1,
  countFailure: true,
  countDropset: false,
  sort: 'need',
  includeZero: false,
  suggestionsPerMuscle: 2,
  preferDoneExercises: true,
  autoClosePlan: true,
  zeroNeutral: true,
  showMissing: true,
  showBar: true,
  showBody: true,
  bodyView: 'both',
  historyWeeks: 12,
  theme: 'dark',
  weightUnit: 'auto',
  lastBackupAt: null,
}

export const HISTORY_WEEKS = [4, 8, 12, 24] as const

export const LOWER_BODY_MUSCLES = [
  'Quàdriceps', 'Isquiotibials', 'Glutis', 'Abductors', 'Adductors', 'Bessons', 'Soli',
]
