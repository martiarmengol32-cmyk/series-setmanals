import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { MuscleCard } from '../components/MuscleCard'
import { Segmented } from '../components/fields'
import { BodyMap } from '../components/BodyMap'
import { ContributionList } from '../components/ContributionList'
import { MuscleSheet } from '../components/MuscleSheet'
import { StarIcon } from '../components/PriorityStar'
import { TitleQuestion } from '../components/TitleQuestion'
import { WeekHeader } from '../components/WeekHeader'
import { db, updateSettings } from '../db/db'
import { useToday } from '../hooks/useToday'
import { useWeek, type DashboardRow } from '../hooks/useWeek'
import { t } from '../i18n/ca'
import { bandStyle } from '../components/bandStyle'
import { SORTS } from './settings/SimplePages'
import { sortByNeed } from '../lib/targets'
import { weekStartOf } from '../lib/week'
import type { DayString, Settings } from '../types'


interface Props {
  settings: Settings
  onImport: () => void
  onPlan: () => void
}

export function Dashboard({ settings: { firstWeekday }, onImport, onPlan }: Props) {
  const today = useToday()
  const currentWeekStart = weekStartOf(today, firstWeekday)
  // null follows the current week, also when a new one starts while the app is open.
  const [pastWeek, setPastWeek] = useState<DayString | null>(null)
  const [bodyAfter, setBodyAfter] = useState(false)
  const [openMuscle, setOpenMuscle] = useState<string | null>(null)
  const weekStart = pastWeek ?? currentWeekStart
  const isCurrentWeek = weekStart === currentWeekStart

  const week = useWeek(weekStart)
  const workoutCount = useLiveQuery(() => db.workouts.count())
  if (!week || workoutCount === undefined) return null

  const { settings, rows, pendingElbow, unmapped, exercises, plan } = week
  const started = rows.filter((row) => row.total > 0)
  const zeros = rows.filter((row) => row.total === 0)
  // Muscles at 0 go to their own quiet block, unless the user wants them as normal cards.
  const untouched = settings.zeroNeutral ? zeros : []
  const plainZeros = settings.zeroNeutral ? [] : zeros
  const cards = settings.zeroNeutral ? started : rows
  const planChanges = rows.some((row) => row.after !== row.total)
  const opened = rows.find((row) => row.muscle.id === openMuscle)

  const grid = (list: DashboardRow[]) => (
    <div className="grid">
      {list.map((row) => (
        <MuscleCard
          key={row.muscle.id}
          row={row}
          settings={settings}
          isCurrentWeek={isCurrentWeek}
          onOpen={() => setOpenMuscle(row.muscle.id)}
        />
      ))}
    </div>
  )
  const region = (title: string, list: DashboardRow[]) =>
    list.length > 0 && (
      <section>
        <h2 className="section-title">{title}</h2>
        {grid(list)}
      </section>
    )

  return (
    <main>
      <WeekHeader
        weekStart={weekStart}
        currentWeekStart={currentWeekStart}
        today={today}
        onChange={(next) => setPastWeek(next === currentWeekStart ? null : next)}
      />

      {isCurrentWeek && workoutCount > 0 && (
        <button className="button primary" onClick={onPlan}>
          {plan ? t.continuePlan(plan.items.reduce((sum, item) => sum + item.sets, 0)) : t.planToday}
        </button>
      )}

      {workoutCount === 0 && (
        <section className="empty">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyBody}</p>
          <button className="button primary" onClick={onImport}>
            {t.importTitle}
          </button>
        </section>
      )}

      {settings.showBody && (
        <section className="body-panel">
          {planChanges && (
            <Segmented
              label={t.bodyMode}
              options={[['now', t.bodyNow], ['after', t.bodyAfter]]}
              value={bodyAfter ? 'after' : 'now'}
              onChange={(mode) => setBodyAfter(mode === 'after')}
            />
          )}
          <BodyMap key={settings.bodyView} rows={rows} settings={settings} afterPlan={bodyAfter && planChanges} onOpen={setOpenMuscle} />
        </section>
      )}

      {pendingElbow.length > 0 && (
        <details className="notice">
          <summary>{t.pendingTitle(pendingElbow.reduce((sum, item) => sum + item.sets, 0))}</summary>
          <p>{t.pendingBody}</p>
          <ContributionList items={pendingElbow} />
        </details>
      )}

      {unmapped.size > 0 && (
        <details className="notice">
          <summary>{t.unmappedTitle(unmapped.size)}</summary>
          <p>{t.unmappedBody}</p>
          <ul>
            {[...unmapped].map(([title, sets]) => (
              <TitleQuestion key={title} item={{ title, sets }} match={undefined} exercises={exercises} />
            ))}
          </ul>
        </details>
      )}

      {cards.length > 0 && (
        <>
          <Segmented label={t.sortLabel} options={SORTS} value={settings.sort} onChange={(sort) => updateSettings({ sort })} />
          {settings.sort === 'need' && grid([...sortByNeed(started), ...plainZeros])}
          {settings.sort === 'custom' && grid(cards)}
          {settings.sort === 'region' && (
            <>
              {region(t.upperBody, cards.filter((row) => row.muscle.region === 'upper'))}
              {region(t.lowerBody, cards.filter((row) => row.muscle.region === 'lower'))}
            </>
          )}
        </>
      )}

      {untouched.length > 0 && (
        <section className="untouched">
          <h2>{isCurrentWeek ? t.zeroTitle : t.zeroTitlePast}</h2>
          <div className="chips">
            {untouched.map(({ muscle, after }) => (
              <button key={muscle.id} className="chip" onClick={() => setOpenMuscle(muscle.id)}>
                {muscle.name}
                {after > 0 && <span className="band-text" style={bandStyle(after, settings.bands)}>→ {after}</span>}
                {muscle.priority && <StarIcon filled />}
              </button>
            ))}
          </div>
        </section>
      )}

      {opened && <MuscleSheet key={opened.muscle.id} row={opened} settings={settings} onClose={() => setOpenMuscle(null)} />}
    </main>
  )
}
