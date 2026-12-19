import { t, typedSetsLabel } from '../i18n/ca'
import type { Elbow, SetType } from '../types'
import { ElbowSelector } from './ElbowSelector'

interface Counter {
  type: SetType
  value: number
  min: number
  onChange: (value: number) => void
}

interface Props {
  name: string
  variable?: boolean
  counters: Counter[]
  /** Only for exercises whose muscle depends on the elbow. */
  elbow?: { value: Elbow | null; onChange: (elbow: Elbow) => void }
  removeLabel: string
  onRemove: () => void
}

/** One exercise with its sets, as edited in plans, templates and workouts. */
export function ExerciseRow({ name, variable, counters, elbow, removeLabel, onRemove }: Props) {
  return (
    <li className="question">
      <div className="plan-item">
        <strong>
          {name}
          {variable && <span className="variable" role="img" aria-label={t.variable} title={t.variable}>≈</span>}
        </strong>
        <button className="icon-button" aria-label={removeLabel} onClick={onRemove}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      {counters.map(({ type, value, min, onChange }) => (
        <div key={type} className="stepper">
          <button className="button" aria-label={t.lessSets(name)} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
          <output>{typedSetsLabel(type, value)}</output>
          <button className="button" aria-label={t.moreSets(name)} onClick={() => onChange(value + 1)}>+</button>
        </div>
      ))}
      {elbow && (
        <>
          {!elbow.value && <p className="warning">{t.elbowRequired}</p>}
          <ElbowSelector value={elbow.value} onChange={elbow.onChange} />
        </>
      )}
    </li>
  )
}
