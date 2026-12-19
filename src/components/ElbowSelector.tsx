import { elbowLabel, t } from '../i18n/ca'
import type { Elbow } from '../types'

interface Props {
  value: Elbow | null | undefined
  onChange: (elbow: Elbow) => void
}

export function ElbowSelector({ value, onChange }: Props) {
  return (
    <div className="segmented elbow" role="group" aria-label={t.elbowQuestion}>
      {(['open', 'closed'] as const).map((elbow) => (
        <button key={elbow} aria-pressed={value === elbow} onClick={() => onChange(elbow)}>
          {elbowLabel(elbow)}
        </button>
      ))}
    </div>
  )
}
