import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { db } from '../db/db'
import { t } from '../i18n/ca'
import { searchByName } from '../lib/search'
import type { Exercise } from '../types'
import { Sheet } from './Sheet'

interface Props {
  title: string
  onPick: (exercise: Exercise) => void
  onClose: () => void
}

export function ExercisePicker({ title, onPick, onClose }: Props) {
  const [query, setQuery] = useState('')
  const data = useLiveQuery(async () => ({
    exercises: (await db.exercises.orderBy('name').toArray())
      .filter((e) => !e.archived)
      .sort((a, b) => a.name.localeCompare(b.name, 'ca')),
    muscles: new Map((await db.muscles.toArray()).map((m) => [m.id, m.name])),
  }))
  const results = useMemo(() => searchByName(data?.exercises ?? [], query), [data, query])

  return (
    <Sheet title={title} tall onClose={onClose}>
      {(close) => (
        <>
          <input
            className="search"
            type="search"
            placeholder={t.searchExercise}
            aria-label={t.searchExercise}
            autoComplete="off"
            autoCorrect="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="picker">
            {results.map((exercise) => (
              <li key={exercise.id}>
                <button
                  onClick={() => {
                    onPick(exercise)
                    close()
                  }}
                >
                  {exercise.name}
                  <small>
                    {exercise.elbow ? t.dependsOnElbow : exercise.muscleIds.map((id) => data?.muscles.get(id)).join(', ')}
                  </small>
                </button>
              </li>
            ))}
            {data && results.length === 0 && <li className="muted">{t.noResults}</li>}
          </ul>
          <button className="button" onClick={close}>{t.close}</button>
        </>
      )}
    </Sheet>
  )
}
