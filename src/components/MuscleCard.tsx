import type { DashboardRow } from '../hooks/useWeek'
import { setsLabel, t } from '../i18n/ca'
import { bandFor } from '../lib/bands'
import type { Settings } from '../types'
import { bandStyle } from './bandStyle'
import { PriorityStar } from './PriorityStar'

interface Props {
  row: DashboardRow
  settings: Settings
  isCurrentWeek: boolean
  onOpen: () => void
}

export function statusText(row: DashboardRow, maxSets: number, isCurrentWeek: boolean): string {
  if (row.total > maxSets) return t.overMax
  if (row.missing === null) return t.notStarted
  if (!row.missing) return t.targetReached
  return isCurrentWeek ? t.missing(row.missing) : t.missingPast(row.missing)
}

export function MuscleCard({ row, settings, isCurrentWeek, onOpen }: Props) {
  const { muscle, total } = row
  const { bands, maxSets } = settings
  // At 0 a card only exists when the user asked for it in the colour of the first band.
  const colorSets = total || Math.min(...bands.map((b) => b.min))
  const band = bandFor(colorSets, bands)
  const marks = bands.map((b) => b.min).filter((min) => min > 1 && min < maxSets)
  const percent = (n: number) => `${Math.min(100, (n / maxSets) * 100)}%`

  return (
    <article className="card" style={bandStyle(colorSets, bands)}>
      <button className="card-open" onClick={onOpen}>
        <span className="card-name">{muscle.name}</span>
        <span className="card-total band-text">
          <strong>{total}</strong>
          {row.after !== total && (
            <span className="card-after band-text" style={bandStyle(row.after, bands)} role="img" aria-label={t.withPlan(row.after)}>
              → {row.after}
            </span>
          )}
          {total > 0 && band?.label && row.after === total && <span className="card-label">{band.label}</span>}
        </span>
 {(settings.showMissing || total > maxSets) && <span className="card-status">{statusText(row, maxSets, isCurrentWeek)}</span>}
        {settings.showBar && <span className="bar" role="img" aria-label={`${setsLabel(total)} de ${maxSets}`}>
          <span className="bar-fill" style={{ width: percent(total) }} />
          {marks.map((mark) => (
            <span key={mark} className="bar-mark" style={{ left: percent(mark) }} />
          ))}
        </span>}
      </button>
      <PriorityStar muscle={muscle} />
    </article>
  )
}
