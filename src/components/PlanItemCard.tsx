import { t } from '../i18n/ca'
import type { Exercise, PlanItem } from '../types'
import { ExerciseRow } from './ExerciseRow'

interface Props {
  item: PlanItem
  exercise: Exercise | undefined
  removeLabel?: (name: string) => string
  onChange: (change: (item: PlanItem) => PlanItem) => void
  onRemove: () => void
}

export function PlanItemCard({ item, exercise, removeLabel = t.removeFromPlan, onChange, onRemove }: Props) {
  const name = exercise?.name ?? item.exerciseId
  return (
    <ExerciseRow
      name={name}
      variable={exercise?.variable}
      // Relative to the saved value, so quick taps are never lost.
      counters={[{ type: 'normal', value: item.sets, min: 1, onChange: (sets) => onChange((i) => ({ ...i, sets: Math.max(1, i.sets + sets - item.sets) })) }]}
      elbow={exercise?.elbow && { value: item.elbow, onChange: (elbow) => onChange((i) => ({ ...i, elbow })) }}
      removeLabel={removeLabel(name)}
      onRemove={onRemove}
    />
  )
}
