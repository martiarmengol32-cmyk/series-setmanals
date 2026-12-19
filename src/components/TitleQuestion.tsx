import { useState } from 'react'
import { saveHevyMatch } from '../db/hevyImports'
import { setsLabel, t } from '../i18n/ca'
import type { TitleCount } from '../lib/hevy/buildPreview'
import type { Exercise, HevyMapEntry } from '../types'
import { ElbowSelector } from './ElbowSelector'
import { ExercisePicker } from './ExercisePicker'

interface Props {
  item: TitleCount
  match: HevyMapEntry | undefined
  exercises: Map<string, Exercise>
}

/** One Hevy title: which exercise it is, whether the match is right, and the elbow for rows. */
export function TitleQuestion({ item, match, exercises }: Props) {
  const [picking, setPicking] = useState(false)
  const exercise = match?.exerciseId ? exercises.get(match.exerciseId) : undefined
  const ignored = match?.status === 'ignored'

  return (
    <li className="question">
      <div className="day-row">
        <strong>{item.title}</strong>
        <span className="muted">{setsLabel(item.sets)}</span>
      </div>
      <p className={exercise ? '' : 'muted'}>{ignored ? t.doesNotCount : exercise?.name}</p>
      <div className="question-actions">
        {match?.status === 'review' && (
          <button className="button small primary" onClick={() => saveHevyMatch({ ...match, status: 'ok' })}>
            {t.correct}
          </button>
        )}
        <button className="button small" onClick={() => setPicking(true)}>{exercise ? t.change : t.choose}</button>
        {!ignored && (
          <button className="button small" onClick={() => saveHevyMatch({ hevyTitle: item.title, status: 'ignored' })}>
            {t.doesNotCount}
          </button>
        )}
      </div>
      {match && exercise?.elbow && (
        <ElbowSelector value={match.defaultElbow} onChange={(defaultElbow) => saveHevyMatch({ ...match, defaultElbow })} />
      )}
      {picking && (
        <ExercisePicker
          title={item.title}
          onClose={() => setPicking(false)}
          onPick={(picked) => saveHevyMatch({ hevyTitle: item.title, exerciseId: picked.id, status: 'ok' })}
        />
      )}
    </li>
  )
}
