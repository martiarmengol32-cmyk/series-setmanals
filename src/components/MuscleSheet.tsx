import type { DashboardRow } from '../hooks/useWeek'
import { t } from '../i18n/ca'
import type { Settings } from '../types'
import { bandStyle } from './bandStyle'
import { ContributionList } from './ContributionList'
import { StarIcon, togglePriority } from './PriorityStar'
import { Sheet } from './Sheet'

interface Props {
  row: DashboardRow
  settings: Settings
  onClose: () => void
}

export function MuscleSheet({ row, settings, onClose }: Props) {
  const { muscle, total, target, contributions } = row
  return (
    <Sheet title={muscle.name} subtitle={t.target(target)} onClose={onClose} aside={
      <strong className="sheet-total band-text" style={bandStyle(total, settings.bands)}>{total}</strong>
    }>
      {(close) => (
        <>
          {contributions.length > 0 ? <ContributionList items={contributions} /> : <p className="muted">{t.noSets}</p>}
          <div className="sheet-actions">
            <button className={`button ${muscle.priority ? 'starred' : ''}`} aria-pressed={muscle.priority} onClick={() => togglePriority(muscle)}>
              <StarIcon filled={muscle.priority} />
              {muscle.priority ? t.priorityOn : t.priorityOff}
            </button>
            <button className="button" onClick={close}>{t.close}</button>
          </div>
        </>
      )}
    </Sheet>
  )
}
