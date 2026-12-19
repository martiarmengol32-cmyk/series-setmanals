import { setEntryElbow } from '../db/hevyImports'
import { dayLabel, setsLabel, t } from '../i18n/ca'
import type { Contribution } from '../lib/weeklySets'
import { ElbowSelector } from './ElbowSelector'

/** Exercises and days behind a number of sets. Rows let you change the elbow in place. */
export function ContributionList({ items }: { items: Contribution[] }) {
  const byDay = new Map<string, Contribution[]>()
  for (const item of items) byDay.set(item.date, [...(byDay.get(item.date) ?? []), item])
  const days = [...byDay].sort(([a], [b]) => a.localeCompare(b))

  return days.map(([date, list]) => (
    <section key={date} className="day">
      <h3>{dayLabel(date)}</h3>
      <ul>
        {list.map((item) => (
          <li key={item.entryId}>
            <div className="day-row">
              <span>
                {item.exerciseName}
                {item.variable && (
                  <span className="variable" role="img" aria-label={t.variable} title={t.variable}>
                    ≈
                  </span>
                )}
              </span>
              <span className="day-sets">{setsLabel(item.sets)}</span>
            </div>
            {item.needsElbow && (
              <ElbowSelector value={item.elbow} onChange={(elbow) => setEntryElbow(item.workoutId, item.entryId, elbow)} />
            )}
          </li>
        ))}
      </ul>
    </section>
  ))
}
