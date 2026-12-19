import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Switch } from '../../components/fields'
import { Sheet } from '../../components/Sheet'
import { archiveExercise, deleteExercise, exerciseUses, saveExercise, type ExerciseProblem } from '../../db/catalog'
import { db } from '../../db/db'
import { ts } from '../../i18n/caSettings'
import type { Exercise } from '../../types'

export const newExercise = (name = ''): Exercise => ({
  id: `own-${Date.now()}`,
  name,
  muscleIds: [],
  variable: false,
  origin: 'own',
  archived: false,
})

interface Props {
  exercise: Exercise
  /** True when the exercise is not in the catalogue yet. */
  isNew: boolean
  onDuplicate?: (copy: Exercise) => void
  onSaved?: (exercise: Exercise) => void
  onClose: () => void
}

export function ExerciseEditor({ exercise, isNew, onDuplicate, onSaved, onClose }: Props) {
  const [draft, setDraft] = useState(exercise)
  const [problem, setProblem] = useState<ExerciseProblem | 'used' | null>(null)
  const muscles = useLiveQuery(() => db.muscles.orderBy('order').toArray())
  const uses = useLiveQuery(() => exerciseUses(exercise.id), [exercise.id])
  if (!muscles || uses === undefined) return null

  const edit = (changes: Partial<Exercise>) => {
    setProblem(null)
    setDraft({ ...draft, ...changes })
  }
  const toggleMuscle = (id: string) =>
    edit({ muscleIds: draft.muscleIds.includes(id) ? draft.muscleIds.filter((m) => m !== id) : [...draft.muscleIds, id] })

  const save = async (close: () => void) => {
    if (uses > 0 && !window.confirm(ts.affectsPastConfirm)) return
    const found = await saveExercise(draft)
    setProblem(found)
    if (found) return
    onSaved?.(draft)
    close()
  }

  const elbowSelect = (side: 'open' | 'closed', label: string) => (
    <label className="field">
      <span>{label}</span>
      <select value={draft.elbow?.[side]} onChange={(e) => draft.elbow && edit({ elbow: { ...draft.elbow, [side]: e.target.value } })}>
        <option value="" disabled>{ts.chooseMuscle}</option>
        {muscles.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
    </label>
  )

  return (
    <Sheet title={isNew ? ts.newExercise : ts.editExercise} onClose={onClose}>
      {(close) => (
        <>
          {uses > 0 && <p className="muted">{ts.affectsPast(uses)}</p>}
          <label>
            <small>{ts.name}</small>
            <input className="text" value={draft.name} maxLength={80} onChange={(e) => edit({ name: e.target.value })} />
          </label>
          <div className="fields">
            <Switch label={ts.variable} checked={draft.variable} onChange={(variable) => edit({ variable })} />
            <Switch label={ts.elbowDependent} checked={Boolean(draft.elbow)} onChange={(on) => edit({ elbow: on ? { open: '', closed: '' } : undefined })} />
            {draft.elbow && elbowSelect('open', ts.elbowOpen)}
            {draft.elbow && elbowSelect('closed', ts.elbowClosed)}
          </div>
          {!draft.elbow && (
            <div role="group" aria-label={ts.directMuscles}>
              <small>{ts.directMuscles}</small>
              <div className="chips">
                {muscles.map((m) => (
                  <button key={m.id} className="chip" aria-pressed={draft.muscleIds.includes(m.id)} onClick={() => toggleMuscle(m.id)}>
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {problem && <p className="warning" role="alert">{problem === 'used' ? ts.cannotDelete : ts.exerciseProblem(problem)}</p>}
          <button className="button primary" onClick={() => save(close)}>{ts.save}</button>
          {!isNew && (
            <div className="question-actions">
              {onDuplicate && (
                <button className="button small" onClick={() => onDuplicate({ ...draft, ...newExercise(ts.copyOf(draft.name)), muscleIds: draft.muscleIds, variable: draft.variable })}>
                  {ts.duplicate}
                </button>
              )}
              <button className="button small" onClick={async () => { await archiveExercise(exercise.id, !exercise.archived); close() }}>
                {exercise.archived ? ts.unarchive : ts.archive}
              </button>
              <button
                className="button small"
                onClick={async () => {
                  if (uses > 0) return setProblem('used')
                  if (!window.confirm(ts.deleteExerciseConfirm(exercise.name))) return
                  if (await deleteExercise(exercise.id)) close()
                  else setProblem('used')
                }}
              >
                {ts.delete}
              </button>
            </div>
          )}
          <button className="button" onClick={close}>{ts.cancel}</button>
        </>
      )}
    </Sheet>
  )
}
