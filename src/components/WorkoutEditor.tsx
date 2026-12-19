import { useMemo, useRef, useState } from 'react'
import { saveWorkout, deleteWorkout, type WorkoutProblem } from '../db/workouts'
import { t } from '../i18n/ca'
import { ts } from '../i18n/caSettings'
import type { HevyLookup } from '../lib/hevy/map'
import type { Usage } from '../lib/usage'
import type { DayString, Exercise, SetType, Workout, WorkoutEntry } from '../types'
import { ExercisePicker } from './ExercisePicker'
import { ExerciseRow } from './ExerciseRow'

const SET_TYPES: SetType[] = ['normal', 'failure', 'dropset', 'warmup']
const DEFAULT_SETS = 3

interface Props {
  workout: Workout
  isNew: boolean
  today: DayString
  exercises: Map<string, Exercise>
  lookup: HevyLookup
  usage: Usage
  onClose: () => void
}

/** Full-screen editor for one workout of any origin. Nothing is saved until the button is pressed. */
export function WorkoutEditor({ workout, isNew, today, exercises, lookup, usage, onClose }: Props) {
  const [draft, setDraft] = useState(workout)
  const [picking, setPicking] = useState(false)
  const [problem, setProblem] = useState<WorkoutProblem | null>(null)
  const nextId = useRef(0)
  // The kinds of sets each row had at first keep their counter, even once they reach 0.
  const typesOf = useMemo(() => {
    const types = new Map(workout.entries.map((e) => [e.id, SET_TYPES.filter((type) => type === 'normal' || e.sets[type])]))
    return (id: string) => types.get(id) ?? (['normal'] as SetType[])
  }, [workout])

  const edit = (changes: Partial<Workout>) => {
    setProblem(null)
    setDraft((current) => ({ ...current, ...changes }))
  }
  const editEntries = (change: (entries: WorkoutEntry[]) => WorkoutEntry[]) => {
    setProblem(null)
    setDraft((current) => ({ ...current, entries: change(current.entries) }))
  }
  const editEntry = (id: string, change: (entry: WorkoutEntry) => WorkoutEntry) =>
    editEntries((entries) => entries.map((entry) => (entry.id === id ? change(entry) : entry)))

  const add = (exercise: Exercise) =>
    editEntries((entries) => [
      ...entries,
      {
        id: `added-${Date.now()}-${nextId.current++}`,
        exerciseId: exercise.id,
        elbow: exercise.elbow ? usage.lastElbow(exercise.id) : null,
        sets: { normal: DEFAULT_SETS },
      },
    ])

  const close = () => {
    if (draft === workout || window.confirm(t.leaveUnsaved)) onClose()
  }
  const save = async () => {
    const found = await saveWorkout({ ...draft, title: draft.title.trim() || t.workoutTitle }, today)
    if (found) setProblem(found)
    else onClose()
  }
  const remove = async () => {
    if (!window.confirm(workout.hevyKey ? t.deleteHevyWorkoutConfirm : t.deleteWorkoutConfirm)) return
    await deleteWorkout(workout.id)
    onClose()
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={isNew ? t.logWorkout : t.editWorkout}>
      <main>
        <div>
          <button className="back" onClick={close}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {t.workoutsTab}
          </button>
          <h1 className="screen-title">{isNew ? t.logWorkout : t.editWorkout}</h1>
        </div>
        <div className="fields">
          <label className="field">
            <span>{t.date}</span>
            <input className="date" type="date" max={today} value={draft.date} onChange={(e) => edit({ date: e.target.value })} />
          </label>
          <label className="field">
            <span>{ts.name}</span>
            <input className="text" value={draft.title} onChange={(e) => edit({ title: e.target.value })} />
          </label>
        </div>

        {draft.entries.length > 0 && (
          <ul className="plan-list">
            {draft.entries.map((entry) => {
              const exercise = exercises.get((entry.hevyTitle ? lookup(entry.hevyTitle)?.exerciseId : entry.exerciseId) ?? '')
              const name = exercise?.name ?? entry.hevyTitle ?? entry.exerciseId ?? ''
              const types = typesOf(entry.id)
              return (
                <ExerciseRow
                  key={entry.id}
                  name={name}
                  variable={exercise?.variable}
                  counters={types.map((type) => ({
                    type,
                    value: entry.sets[type] ?? 0,
                    min: types.length === 1 ? 1 : 0,
                    onChange: (value) => editEntry(entry.id, (e) => ({ ...e, sets: { ...e.sets, [type]: value } })),
                  }))}
                  elbow={exercise?.elbow && { value: entry.elbow, onChange: (elbow) => editEntry(entry.id, (e) => ({ ...e, elbow })) }}
                  removeLabel={t.removeExercise(name)}
                  onRemove={() => editEntries((entries) => entries.filter((e) => e.id !== entry.id))}
                />
              )
            })}
          </ul>
        )}
        <button className="button" onClick={() => setPicking(true)}>{t.addExercise}</button>

        {problem && <p className="warning" role="alert">{t.workoutProblem(problem)}</p>}
        <button className="button primary" onClick={save}>{ts.save}</button>
        {!isNew && <button className="button danger" onClick={remove}>{t.deleteWorkout}</button>}
      </main>
      {picking && <ExercisePicker title={t.addExercise} onPick={add} onClose={() => setPicking(false)} />}
    </div>
  )
}
