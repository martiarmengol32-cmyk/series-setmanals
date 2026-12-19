import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { RestoreButton, Switch } from '../../components/fields'
import { restoreCatalog } from '../../db/catalog'
import { db } from '../../db/db'
import { t } from '../../i18n/ca'
import { ts } from '../../i18n/caSettings'
import { searchByName } from '../../lib/search'
import type { Exercise } from '../../types'
import { ExerciseEditor, newExercise } from './ExerciseEditor'

const trains = (exercise: Exercise, muscleId: string) =>
  exercise.elbow ? Object.values(exercise.elbow).includes(muscleId) : exercise.muscleIds.includes(muscleId)

export function CatalogPage() {
  const [query, setQuery] = useState('')
  const [muscleId, setMuscleId] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [editing, setEditing] = useState<{ exercise: Exercise; isNew: boolean } | null>(null)
  const data = useLiveQuery(async () => ({
    exercises: (await db.exercises.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'ca')),
    muscles: await db.muscles.orderBy('order').toArray(),
  }))
  const results = useMemo(() => {
    const visible = (data?.exercises ?? []).filter((e) => (showArchived || !e.archived) && (!muscleId || trains(e, muscleId)))
    return searchByName(visible, query)
  }, [data, query, muscleId, showArchived])
  if (!data) return null
  const names = new Map(data.muscles.map((m) => [m.id, m.name]))

  return (
    <>
      <button className="button primary" onClick={() => setEditing({ exercise: newExercise(), isNew: true })}>{ts.newExercise}</button>
      <input className="search" type="search" placeholder={t.searchExercise} aria-label={t.searchExercise} autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="fields">
        <label className="field">
          <span>{ts.filterMuscle}</span>
          <select value={muscleId} onChange={(e) => setMuscleId(e.target.value)}>
            <option value="">{ts.allMuscles}</option>
            {data.muscles.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <Switch label={ts.showArchived} checked={showArchived} onChange={setShowArchived} />
      </div>
      <p className="muted" role="status">{results.length === 0 ? t.noResults : ts.exercisesFound(results.length)}</p>
      <ul className="rows">
        {results.map((exercise) => (
          <li key={exercise.id}>
            <button className="row-button" onClick={() => setEditing({ exercise, isNew: false })}>
              <span>
                {exercise.name}
                {exercise.variable && <span className="variable" role="img" aria-label={t.variable}>≈</span>}
                <small>{exercise.elbow ? t.dependsOnElbow : exercise.muscleIds.map((id) => names.get(id)).join(', ')}</small>
              </span>
              <small>{exercise.archived ? ts.archived : exercise.origin === 'own' ? ts.own : ''}</small>
            </button>
          </li>
        ))}
      </ul>
      <RestoreButton label={ts.restoreCatalog} confirm={ts.restoreCatalogConfirm} onRestore={restoreCatalog} />

      {editing && (
        <ExerciseEditor
          key={editing.exercise.id}
          {...editing}
          onDuplicate={(exercise) => setEditing({ exercise, isNew: true })}
          onClose={() => setEditing((current) => (current === editing ? null : current))}
        />
      )}
    </>
  )
}
