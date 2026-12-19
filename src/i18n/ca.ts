import type { WorkoutProblem } from '../db/workouts'
import type { DayString, Elbow, SetType } from '../types'
import { addDays, weekdayOf } from '../lib/week'

const MONTHS = ['gen.', 'febr.', 'març', 'abr.', 'maig', 'juny', 'jul.', 'ag.', 'set.', 'oct.', 'nov.', 'des.']
export const WEEKDAYS = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte']

const parts = (day: DayString) => ({ d: Number(day.slice(8)), m: MONTHS[Number(day.slice(5, 7)) - 1], y: day.slice(0, 4) })

export function weekRange(weekStart: DayString): string {
  const a = parts(weekStart)
  const b = parts(addDays(weekStart, 6))
  return a.m === b.m ? `${a.d} – ${b.d} ${b.m}` : `${a.d} ${a.m} – ${b.d} ${b.m}`
}

export const dayLabel = (day: DayString): string => `${WEEKDAYS[weekdayOf(day)]} ${parts(day).d} ${parts(day).m}`

/** The year is only shown when it is not the current one. */
export const dateLabel = (day: DayString, today: DayString): string =>
  day.slice(0, 4) === today.slice(0, 4) ? dayLabel(day) : `${dayLabel(day)} de ${parts(day).y}`

export const shortDay = (day: DayString): string => `${parts(day).d} ${parts(day).m}`

export const setsLabel = (n: number): string => (n === 1 ? '1 sèrie' : `${n} sèries`)

const SET_TYPE: Record<Exclude<SetType, 'normal'>, string> = { failure: 'al fall', dropset: 'drop set', warmup: 'd’escalfament' }
export const typedSetsLabel = (type: SetType, n: number): string => (type === 'normal' ? setsLabel(n) : `${n} ${SET_TYPE[type]}`)

const WORKOUT_PROBLEM: Record<WorkoutProblem, string> = {
  date: 'Tria una data.',
  future: 'La data no pot ser posterior a avui.',
  empty: 'Afegeix almenys un exercici.',
  elbow: 'Tria el colze de tots els rems.',
}

const ELBOW: Record<Elbow, string> = { open: 'Colze obert', closed: 'Colze tancat' }
export const elbowLabel = (elbow: Elbow): string => ELBOW[elbow]

export const t = {
  thisWeek: 'Aquesta setmana',
  daysLeft: (n: number) => (n === 1 ? 'últim dia' : `queden ${n} dies`),
  previousWeek: 'Setmana anterior',
  nextWeek: 'Setmana següent',
  backToCurrent: 'Torna a la setmana actual',
  sortLabel: 'Ordre dels músculs',
  upperBody: 'Tren superior',
  lowerBody: 'Tren inferior',
  zeroTitle: 'Sense sèries aquesta setmana',
  zeroTitlePast: 'Sense sèries aquella setmana',
  missing: (n: number) => (n === 1 ? 'falta 1' : `falten ${n}`),
  missingPast: (n: number) => (n === 1 ? 'va faltar 1' : `van faltar ${n}`),
  targetReached: 'objectiu fet',
  notStarted: 'sense sèries',
  overMax: 'massa volum',
  addPriority: (name: string) => `Marca ${name} com a prioritari`,
  removePriority: (name: string) => `Treu la prioritat de ${name}`,
  priorityOn: 'Prioritari',
  priorityOff: 'Marca com a prioritari',
  target: (n: number) => `Objectiu: ${setsLabel(n)}`,
  noSets: 'Encara no hi ha cap sèrie d’aquest múscul.',
  close: 'Tanca',
  variable: 'Participació variable',
  pendingTitle: (n: number) => (n === 1 ? '1 sèrie de rem pendent de colze' : `${n} sèries de rem pendents de colze`),
  pendingBody: 'No sumen a cap múscul fins que triïs com anava el colze.',
  elbowQuestion: 'Posició del colze',
  emptyTitle: 'Encara no hi ha entrenaments',
  emptyBody: 'Importa els teus entrenaments de Hevy per veure quantes sèries portes de cada múscul.',
  unmappedTitle: (n: number) => (n === 1 ? '1 exercici de Hevy sense assignar' : `${n} exercicis de Hevy sense assignar`),
  unmappedBody: 'Les seves sèries no compten fins que triïs a quin exercici corresponen.',
  tabs: 'Seccions',
  tabDashboard: 'Tauler',
  tabImport: 'Importar',
  tabSettings: 'Ajustaments',
  importTitle: 'Importar de Hevy',
  importHelp: 'A Hevy: Perfil > Configuració > Exportar i importar dades > Exportar entrenaments. Desa el CSV a Fitxers i tria’l aquí.',
  chooseFile: 'Tria el fitxer CSV',
  chooseOther: 'Tria un altre fitxer',
  readError: 'No s’ha pogut llegir el fitxer. Torna’l a triar.',
  notHevy: (columns: string[]) => `Aquest fitxer no sembla una exportació de Hevy. Hi falten aquestes columnes: ${columns.join(', ')}.`,
  previewWorkouts: (n: number) => (n === 1 ? 'entrenament nou' : 'entrenaments nous'),
  previewValid: 'sèries vàlides',
  previewWarmup: 'd’escalfament, descartades',
  previewExercises: (n: number) => (n === 1 ? 'exercici al fitxer' : 'exercicis al fitxer'),
  alreadyImported: (n: number) => (n === 1 ? '1 entrenament ja s’havia importat i no es repeteix.' : `${n} entrenaments ja s’havien importat i no es repeteixen.`),
  repeatedInFile: (n: number) => (n === 1 ? '1 entrenament surt repetit al fitxer i es compta un sol cop.' : `${n} entrenaments surten repetits al fitxer i es compten un sol cop.`),
  dropsetsIgnored: (n: number) => `${setsLabel(n)} de tipus drop set no compten.`,
  errorsTitle: (n: number) => (n === 1 ? '1 fila no es pot llegir i no s’importarà' : `${n} files no es poden llegir i no s’importaran`),
  rowError: {
    date: (row: number, value: string) => `Fila ${row}: data no reconeguda «${value}»`,
    setType: (row: number, value: string) => `Fila ${row}: tipus de sèrie desconegut «${value}»`,
    exercise: (row: number) => `Fila ${row}: falta el nom de l’exercici`,
    format: (row: number) => `Fila ${row}: el nombre de columnes no és correcte`,
  },
  unknownTitle: 'Exercicis nous',
  unknownBody: 'Tria a quin exercici del catàleg correspon cada un. No t’ho tornaré a preguntar.',
  reviewTitle: 'Correspondències aproximades',
  reviewBody: 'Confirma-les o canvia-les.',
  confirmAll: 'Totes són correctes',
  elbowTitle: 'Colze dels rems',
  elbowBody: 'Com fas normalment cada rem? Es podrà canviar a cada entrenament des del tauler.',
  ignoredTitle: (n: number, sets: number) => `${n === 1 ? '1 exercici que no compta' : `${n} exercicis que no compten`} (${setsLabel(sets)})`,
  choose: 'Tria l’exercici',
  change: 'Canvia',
  correct: 'És correcte',
  confirmed: 'Confirmat',
  doesNotCount: 'No compta',
  pendingElbowWarning: (n: number) => `Queden ${n} rems sense colze. Les seves sèries sortiran com a pendents al tauler.`,
  pendingElbowWarningOne: 'Queda 1 rem sense colze. Les seves sèries sortiran com a pendents al tauler.',
  confirmImport: (n: number) => (n === 1 ? 'Importa 1 entrenament' : `Importa ${n} entrenaments`),
  saveChanges: 'Desa els canvis',
  importDone: (n: number) => (n === 0 ? 'Canvis desats. No hi havia entrenaments nous.' : n === 1 ? '1 entrenament importat.' : `${n} entrenaments importats.`),
  importFailed: 'No s’ha pogut desar la importació. No s’ha canviat res: torna-ho a provar.',
  seeDashboard: 'Veure el tauler',
  pastImports: 'Importacions fetes',
  deleteImport: 'Esborra',
  deleteImportConfirm: (n: number) => `Vols esborrar aquesta importació i ${n === 1 ? 'el seu entrenament' : `els seus ${n} entrenaments`}?`,
  workouts: (n: number) => (n === 1 ? '1 entrenament' : `${n} entrenaments`),
  searchExercise: 'Cerca un exercici',
  noResults: 'Cap exercici coincideix amb la cerca.',
  dependsOnElbow: 'Segons el colze',
  tabPlan: 'Planificar',
  planToday: 'Planificar avui',
  continuePlan: (n: number) => `Continua el pla (${setsLabel(n)})`,
  planTitle: 'Entrenament planificat',
  planEmpty: 'Afegeix els exercicis que vols fer i veuràs com queda la setmana.',
  addExercise: 'Afegeix un exercici',
  whatsMissing: 'Què em falta?',
  includeZero: 'Incloure músculs a 0',
  nothingMissing: 'No et falta res: els músculs que has començat ja arriben a l’objectiu.',
  soFar: (n: number) => `en portes ${n}`,
  needs: (missing: number, perDay: number, days: number) =>
    days > 1 && missing > 1
      ? `Necessita ${setsLabel(missing)}: unes ${perDay} per dia si entrenes els ${days} dies que queden`
      : `Necessita ${setsLabel(missing)}`,
  effectTitle: 'Com queda la setmana',
  fromTo: (before: number, after: number) => `de ${before} a ${after} sèries`,
  withPlan: (n: number) => `${n} amb el pla`,
  overMaxWarning: (name: string, sets: number, max: number) => `${name} arribaria a ${sets} sèries i el màxim recomanat és ${max}.`,
  elbowRequired: 'Tria com anirà el colze perquè compti.',
  removeFromPlan: (name: string) => `Treu ${name} del pla`,
  lessSets: (name: string) => `Una sèrie menys de ${name}`,
  moreSets: (name: string) => `Una sèrie més de ${name}`,
  planSaved: 'El pla es desa sol. Si importes l’entrenament de Hevy del mateix dia, es tancarà i comptarà el de Hevy.',
  finishNeedsElbow: 'Tria el colze de tots els rems per poder-lo marcar com a fet.',
  finishPlan: 'Marca com a fet',
  finishWithHevy: 'Ja hi ha un entrenament de Hevy d’aquest dia. Si marques el pla com a fet, les sèries se sumaran. Vols continuar?',
  planDone: (n: number) => `El pla d’avui està fet i ja compta: ${setsLabel(n)}.`,
  reopenPlan: 'Torna’l a editar',
  stalePlan: (day: string) => `Aquest pla és d’un altre dia (${day}) i, si el marques com a fet, comptarà aquell dia.`,
  movePlan: 'Passa’l a avui',
  discardPlan: 'Descarta el pla',
  discardConfirm: 'Vols descartar aquest pla?',
  planReplaced: 'El pla del mateix dia es tancarà i comptarà l’entrenament de Hevy.',
  bodyFront: 'Davant',
  bodyBack: 'Darrere',
  seeFront: 'Mostra el davant',
  seeBack: 'Mostra el darrere',
  bodyMode: 'Què mostra la silueta',
  bodyNow: 'Ara',
  bodyAfter: 'Després del pla',
  tabHistory: 'Historial',
  historyView: 'Què mostra l’historial',
  musclesTab: 'Músculs',
  workoutsTab: 'Entrenaments',
  historyEmpty: 'Quan tinguis entrenaments, aquí veuràs com evoluciona cada múscul.',
  muscle: 'Múscul',
  historyWeeks: 'Últimes setmanes',
  chartTitle: (name: string) => `${name}: sèries per setmana`,
  chartHelp: (target: number) => `Les línies marquen on canvia el color. Objectiu: ${setsLabel(target)}.`,
  weekByWeek: 'Setmana a setmana',
  weekInProgress: 'Aquesta setmana, encara en curs',
  logWorkout: 'Registra un entrenament',
  editWorkout: 'Edita l’entrenament',
  workoutTitle: 'Entrenament',
  noWorkouts: 'Encara no hi ha cap entrenament desat.',
  replacedByHevy: 'No compta: el substitueix el de Hevy del mateix dia',
  showMore: 'Mostra’n més',
  date: 'Data',
  removeExercise: (name: string) => `Treu ${name}`,
  leaveUnsaved: 'Vols sortir sense desar els canvis?',
  deleteWorkout: 'Esborra l’entrenament',
  deleteWorkoutConfirm: 'Vols esborrar aquest entrenament?',
  deleteHevyWorkoutConfirm: 'Vols esborrar aquest entrenament? No tornarà a entrar quan importis de Hevy.',
  workoutProblem: (problem: WorkoutProblem) => WORKOUT_PROBLEM[problem],
  useTemplate: 'Fes servir una plantilla',
  saveTemplate: 'Desa com a plantilla',
  templateExample: 'Per exemple, Torso A',
  templateSaved: (name: string) => `Plantilla «${name}» desada. La pots editar a Ajustaments > Planificació.`,
  loadError: 'No s’han pogut obrir les dades d’aquest dispositiu. Tanca l’app i torna-la a obrir.',
}
