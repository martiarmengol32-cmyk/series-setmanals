export type Elbow = 'open' | 'closed'
export type SetType = 'normal' | 'failure' | 'dropset' | 'warmup'
export type Region = 'upper' | 'lower'

/** Local calendar day as `YYYY-MM-DD`. Never converted through a time zone. */
export type DayString = string

export interface Muscle {
  id: string
  name: string
  order: number
  priority: boolean
  hidden: boolean
  customTarget?: number
  region: Region
  /** Zone of the body map. Missing: the default one. Empty: not on the map. */
  bodyZone?: string
}

export interface Exercise {
  id: string
  name: string
  muscleIds: string[]
  variable: boolean
  /** Present only when the trained muscle depends on the elbow position. Values are muscle ids. */
  elbow?: { open: string; closed: string }
  origin: 'catalog' | 'own'
  archived: boolean
}

export interface WorkoutEntry {
  id: string
  exerciseId?: string
  hevyTitle?: string
  /** null means "not known yet" for exercises that depend on the elbow. */
  elbow: Elbow | null
  sets: Partial<Record<SetType, number>>
}

export interface Workout {
  id: string
  date: DayString
  startTime?: string
  title: string
  source: 'hevy' | 'manual' | 'plan'
  entries: WorkoutEntry[]
  hevyKey?: string
  importId?: string
  rawRows?: Record<string, string>[]
  planId?: string
  /** Set when another workout replaces this one, so it is not counted twice. */
  supersededBy?: string
}

export interface PlanItem {
  id: string
  exerciseId: string
  sets: number
  /** null on a row means the user still has to choose. */
  elbow: Elbow | null
}

export interface Plan {
  id: string
  date: DayString
  /** draft: being prepared. done: finished by hand. closed: replaced by the Hevy workout. */
  status: 'draft' | 'done' | 'closed'
  items: PlanItem[]
}

/** A saved plan to start from on another day. */
export interface Template {
  id: string
  name: string
  items: PlanItem[]
}

/** A Hevy workout deleted by the user, so that later imports skip it. */
export interface DeletedHevy {
  hevyKey: string
}

export interface HevyMapEntry {
  /** Exact exercise title as exported by Hevy. */
  hevyTitle: string
  exerciseId?: string
  defaultElbow?: Elbow
  /**
   * ok: confirmed. review: approximate match, still to confirm.
   * ignored: not hypertrophy work. unmatched: nothing similar in the catalogue.
   */
  status: 'ok' | 'review' | 'ignored' | 'unmatched'
}

export interface HevyImport {
  id: string
  importedAt: string
  fileName: string
  workoutCount: number
  weightUnit?: WeightUnit | null
}

export interface Band {
  id: string
  min: number
  /** null means no upper limit. */
  max: number | null
  color: string
  label: string
}

export interface Targets {
  normal: number
  priority: number
}

export type SortMode = 'need' | 'region' | 'custom'
export type BodyView = 'front' | 'back' | 'both'
export type Theme = 'dark' | 'light' | 'system'
export type HistoryWeeks = 4 | 8 | 12 | 24
export type WeightUnit = 'kg' | 'lb'

export interface Settings {
  bands: Band[]
  targets: Targets
  maxSets: number
  /** 0 = Sunday, 1 = Monday, as in Date.getDay(). */
  firstWeekday: number
  countFailure: boolean
  countDropset: boolean
  sort: SortMode
  /** "Què em falta?" also lists muscles without sets this week. */
  includeZero: boolean
  suggestionsPerMuscle: 0 | 1 | 2
  preferDoneExercises: boolean
  autoClosePlan: boolean
  /** When false, muscles at 0 get a normal card with the colour of the first band. */
  zeroNeutral: boolean
  showMissing: boolean
  showBar: boolean
  showBody: boolean
  bodyView: BodyView
  historyWeeks: HistoryWeeks
  theme: Theme
  weightUnit: 'auto' | WeightUnit
  lastBackupAt: string | null
}
