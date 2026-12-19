import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useMemo, useState } from 'react'
import { bandStyle } from '../components/bandStyle'
import { Segmented } from '../components/fields'
import { WorkoutEditor } from '../components/WorkoutEditor'
import { HISTORY_WEEKS } from '../config/defaults'
import { db, updateSettings } from '../db/db'
import { newWorkout } from '../db/workouts'
import { useToday } from '../hooks/useToday'
import { dateLabel, setsLabel, t, weekRange } from '../i18n/ca'
import { resolveWorkouts, toLookup } from '../lib/hevy/map'
import { weeklyHistory } from '../lib/history'
import { targetFor } from '../lib/targets'
import { exerciseUsage } from '../lib/usage'
import { weekStartOf } from '../lib/week'
import { countedSets } from '../lib/weeklySets'
import type { Settings, Workout } from '../types'

const HistoryChart = lazy(() => import('../components/HistoryChart'))
const PAGE = 20

export function History({ settings }: { settings: Settings }) {
  const today = useToday()
  const weekStart = weekStartOf(today, settings.firstWeekday)
  const [view, setView] = useState<'muscles' | 'workouts'>('muscles')
  const [chosen, setChosen] = useState<string | null>(null)
  const [visible, setVisible] = useState(PAGE)
  const [editing, setEditing] = useState<{ workout: Workout; isNew: boolean } | null>(null)

  const data = useLiveQuery(async () => ({
    muscles: (await db.muscles.orderBy('order').toArray()).filter((m) => !m.hidden),
    exercises: new Map((await db.exercises.toArray()).map((e) => [e.id, e])),
    workouts: await db.workouts.toArray(),
    hevyMap: await db.hevyMap.toArray(),
  }))
  const derived = useMemo(() => {
    if (!data) return undefined
    const lookup = toLookup(data.hevyMap)
    const resolved = resolveWorkouts(data.workouts, lookup)
    return {
      lookup,
      usage: exerciseUsage(resolved),
      weeks: weeklyHistory(resolved, data.exercises, { ...settings, weekStart }, settings.historyWeeks),
      newestFirst: [...data.workouts].sort((a, b) => `${b.date} ${b.startTime ?? ''}`.localeCompare(`${a.date} ${a.startTime ?? ''}`)),
    }
  }, [data, settings, weekStart])
  if (!data || !derived) return null

  const { lookup, usage, weeks, newestFirst } = derived
  const muscle =
    data.muscles.find((m) => m.id === chosen) ??
    data.muscles.find((m) => weeks.some((week) => week.totals.has(m.id))) ??
    data.muscles[0]
  const points = muscle ? weeks.map((week) => ({ weekStart: week.weekStart, sets: week.totals.get(muscle.id) ?? 0 })) : []
  const target = muscle ? targetFor(muscle, settings.targets) : 0

  return (
    <>
      <main>
        <h1 className="screen-title">{t.tabHistory}</h1>
        <Segmented label={t.historyView} options={[['muscles', t.musclesTab], ['workouts', t.workoutsTab]]} value={view} onChange={setView} />

        {view === 'muscles' && points.length === 0 && <p className="muted">{t.historyEmpty}</p>}
        {view === 'muscles' && muscle && points.length > 0 && (
          <>
            <div className="fields">
              <label className="field">
                <span>{t.muscle}</span>
                <select value={muscle.id} onChange={(e) => setChosen(e.target.value)}>
                  {data.muscles.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>{t.historyWeeks}</span>
                <select value={settings.historyWeeks} onChange={(e) => updateSettings({ historyWeeks: Number(e.target.value) as Settings['historyWeeks'] })}>
                  {HISTORY_WEEKS.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
            <section className="chart-panel">
              <h2>{t.chartTitle(muscle.name)}</h2>
              <p className="muted">{t.chartHelp(target)}</p>
              <Suspense fallback={<div className="chart-space" />}>
                <HistoryChart label={t.chartTitle(muscle.name)} points={points} bands={settings.bands} target={target} />
              </Suspense>
            </section>
            <ul className="rows week-list" aria-label={t.weekByWeek}>
              {[...points].reverse().map((point) => (
                <li key={point.weekStart}>
                  <span>
                    {weekRange(point.weekStart)}
                    {point.weekStart === weekStart && <small>{t.weekInProgress}</small>}
                  </span>
                  <strong className="band-text" style={bandStyle(point.sets, settings.bands)}>{point.sets}</strong>
                </li>
              ))}
            </ul>
          </>
        )}

        {view === 'workouts' && (
          <>
            <button className="button primary" onClick={() => setEditing({ workout: newWorkout(today, t.workoutTitle), isNew: true })}>{t.logWorkout}</button>
            {newestFirst.length === 0 && <p className="muted">{t.noWorkouts}</p>}
            {newestFirst.length > 0 && (
              <ul className="rows">
                {newestFirst.slice(0, visible).map((workout) => (
                  <li key={workout.id}>
                    <button className="row-button" onClick={() => setEditing({ workout, isNew: false })}>
                      <span>
                        {workout.title}
                        <small>{dateLabel(workout.date, today)}</small>
                        {workout.supersededBy && <small>{t.replacedByHevy}</small>}
                      </span>
                      <span className="day-sets">{setsLabel(workout.entries.reduce((sum, e) => sum + countedSets(e.sets, settings), 0))}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {newestFirst.length > visible && <button className="button" onClick={() => setVisible(visible + PAGE)}>{t.showMore}</button>}
          </>
        )}
      </main>
      {editing && (
        <WorkoutEditor {...editing} today={today} exercises={data.exercises} lookup={lookup} usage={usage} onClose={() => setEditing(null)} />
      )}
    </>
  )
}
