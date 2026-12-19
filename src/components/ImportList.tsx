import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { deleteImport } from '../db/hevyImports'
import { dayLabel, t } from '../i18n/ca'
import { toDayString } from '../lib/week'

export function ImportList() {
  const imports = useLiveQuery(() => db.imports.orderBy('importedAt').reverse().toArray())
  if (!imports?.length) return null
  return (
    <section className="panel">
      <h2>{t.pastImports}</h2>
      <ul>
        {imports.map((item) => (
          <li key={item.id} className="past-import">
            <span>
              {dayLabel(toDayString(new Date(item.importedAt)))}
              <small>{t.workouts(item.workoutCount)}{item.weightUnit && ` · ${item.weightUnit}`}</small>
            </span>
            <button className="button small" onClick={() => window.confirm(t.deleteImportConfirm(item.workoutCount)) && deleteImport(item.id)}>
              {t.deleteImport}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
