import { t, weekRange } from '../i18n/ca'
import { addDays, daysLeft } from '../lib/week'
import type { DayString } from '../types'

interface Props {
  weekStart: DayString
  currentWeekStart: DayString
  today: DayString
  onChange: (weekStart: DayString) => void
}

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function WeekHeader({ weekStart, currentWeekStart, today, onChange }: Props) {
  const isCurrent = weekStart === currentWeekStart
  return (
    <header className="week">
      <button className="icon-button" aria-label={t.previousWeek} onClick={() => onChange(addDays(weekStart, -7))}>
        <Arrow d="M15 5l-7 7 7 7" />
      </button>
      <div className="week-text">
        <h1>{weekRange(weekStart)}</h1>
        {isCurrent ? (
          <p>
            {t.thisWeek} · {t.daysLeft(daysLeft(today, weekStart))}
          </p>
        ) : (
          <button className="link" onClick={() => onChange(currentWeekStart)}>
            {t.backToCurrent}
          </button>
        )}
      </div>
      <button className="icon-button" aria-label={t.nextWeek} disabled={isCurrent} onClick={() => onChange(addDays(weekStart, 7))}>
        <Arrow d="M9 5l7 7-7 7" />
      </button>
    </header>
  )
}
