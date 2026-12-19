import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { BodyMap } from '../components/BodyMap'
import { ExercisePicker } from '../components/ExercisePicker'
import { PlanItemCard } from '../components/PlanItemCard'
import { SaveTemplateSheet, TemplatePicker, useTemplates } from '../components/Templates'
import { Transition } from '../components/Transition'
import { db, updateSettings } from '../db/db'
import { addPlanItem, completePlan, discardPlan, movePlan, removePlanItem, reopenPlan, updatePlanItem } from '../db/plans'
import { applyTemplate } from '../db/templates'
import { useToday } from '../hooks/useToday'
import { useWeek } from '../hooks/useWeek'
import { dayLabel, elbowLabel, setsLabel, t } from '../i18n/ca'
import { resolveWorkouts, toLookup } from '../lib/hevy/map'
import { suggest } from '../lib/suggestions'
import { exerciseUsage } from '../lib/usage'
import { daysLeft, weekStartOf } from '../lib/week'
import type { Elbow, Exercise, Settings } from '../types'

const DEFAULT_SETS = 3
const MAX_SUGGESTED_SETS = 4

export function Plan({ settings }: { settings: Settings }) {
  const today = useToday()
  const weekStart = weekStartOf(today, settings.firstWeekday)
  const week = useWeek(weekStart)
  const [picking, setPicking] = useState(false)
  const [template, setTemplate] = useState<'pick' | 'save' | null>(null)
  const [savedName, setSavedName] = useState('')
  const templates = useTemplates()
  const [showMissing, setShowMissing] = useState(false)

  const history = useLiveQuery(async () => ({
    workouts: await db.workouts.toArray(),
    hevyMap: await db.hevyMap.toArray(),
    donePlan: (await db.plans.where('date').equals(today).toArray()).findLast((p) => p.status === 'done'),
  }), [today])
  const usage = useMemo(
    () => history && exerciseUsage(resolveWorkouts(history.workouts, toLookup(history.hevyMap))),
    [history],
  )
  if (!week || !history || !usage) return null

  const { plan, rows, exercises } = week
  const items = plan?.items ?? []
  const isStale = plan !== undefined && plan.date !== today
  const missingElbow = items.some((item) => exercises.get(item.exerciseId)?.elbow && !item.elbow)
  const affected = rows.filter((row) => row.after !== row.total)
  const overMax = affected.filter((row) => row.after > settings.maxSets)
  const finished = history.workouts.find((w) => w.planId === history.donePlan?.id && !w.supersededBy)
  const left = daysLeft(today, weekStart)

  const suggestions = suggest({
    rows: rows.map(({ muscle, after }) => ({ muscle, total: after })),
    targets: settings.targets,
    exercises,
    usage,
    planned: new Set(items.map((item) => item.exerciseId)),
    daysLeft: left,
    includeZero: settings.includeZero,
    perMuscle: settings.suggestionsPerMuscle,
    preferDone: settings.preferDoneExercises,
  })

  const add = (exercise: Exercise, sets: number, elbow?: Elbow | null) =>
    addPlanItem(today, {
      exerciseId: exercise.id,
      sets,
      elbow: exercise.elbow ? (elbow ?? usage.lastElbow(exercise.id)) : null,
    })

  const finish = async () => {
    if (!plan) return
    const hasHevy = history.workouts.some((w) => w.source === 'hevy' && w.date === plan.date)
    if (hasHevy && !window.confirm(t.finishWithHevy)) return
    await completePlan(plan.id, t.planTitle)
    window.scrollTo(0, 0)
  }

  return (
    <main>
      <div>
        <h1 className="screen-title">{t.planToday}</h1>
        <p className="muted">{dayLabel(today)} · {t.daysLeft(left)}</p>
      </div>

      {!plan && finished && history.donePlan && (
        <div className="notice" role="status">
          <p>{t.planDone(finished.entries.reduce((sum, e) => sum + (e.sets.normal ?? 0), 0))}</p>
          <button className="button small" onClick={() => reopenPlan(history.donePlan!.id)}>{t.reopenPlan}</button>
        </div>
      )}

      {plan && isStale && (
        <div className="notice" role="status">
          <p>{t.stalePlan(dayLabel(plan.date))}</p>
          <div className="question-actions">
            <button className="button small" onClick={() => movePlan(plan.id, today)}>{t.movePlan}</button>
            <button className="button small" onClick={() => discardPlan(plan.id)}>{t.discardPlan}</button>
          </div>
        </div>
      )}

      {plan && (
        <ul className="plan-list">
          {items.map((item) => (
            <PlanItemCard
              key={item.id}
              item={item}
              exercise={exercises.get(item.exerciseId)}
              onChange={(change) => updatePlanItem(plan.id, item.id, change)}
              onRemove={() => removePlanItem(plan.id, item.id)}
            />
          ))}
        </ul>
      )}
      {!plan && <p className="muted">{t.planEmpty}</p>}

      <div className="plan-actions">
        <button className={`button ${plan ? '' : 'primary'}`} onClick={() => setPicking(true)}>{t.addExercise}</button>
        <button className="button" aria-expanded={showMissing} onClick={() => setShowMissing(!showMissing)}>{t.whatsMissing}</button>
        {templates && templates.length > 0 && <button className="button wide" onClick={() => setTemplate('pick')}>{t.useTemplate}</button>}
      </div>

      {showMissing && (
        <section className="panel">
          <label className="switch">
            <input type="checkbox" checked={settings.includeZero} onChange={(e) => updateSettings({ includeZero: e.target.checked })} />
            {t.includeZero}
          </label>
          {suggestions.length === 0 && <p className="muted">{t.nothingMissing}</p>}
          <ul>
            {suggestions.map(({ muscle, total, missing, perDay, options }) => (
              <li key={muscle.id} className="question">
                <div className="day-row">
                  <strong>{muscle.name}</strong>
                  <span className="muted">{t.soFar(total)}</span>
                </div>
                <p>{t.needs(missing, perDay, left)}</p>
                {options.map(({ exercise, elbow }) => {
                  const sets = Math.min(missing, MAX_SUGGESTED_SETS)
                  return (
                    <button key={exercise.id} className="button small suggestion" onClick={() => add(exercise, sets, elbow)}>
                      <span>
                        {exercise.name}
                        {elbow && <small>{elbowLabel(elbow)}</small>}
                      </span>
                      <span>+ {setsLabel(sets)}</span>
                    </button>
                  )
                })}
              </li>
            ))}
          </ul>
        </section>
      )}

      {affected.length > 0 && (
        <section className="panel">
          <h2>{t.effectTitle}</h2>
          {overMax.map((row) => (
            <p key={row.muscle.id} className="warning" role="alert">{t.overMaxWarning(row.muscle.name, row.after, settings.maxSets)}</p>
          ))}
          {settings.showBody && <BodyMap key={settings.bodyView} rows={rows} settings={settings} afterPlan />}
          <ul className="effect">
            {affected.map((row) => (
              <li key={row.muscle.id}>
                <span>{row.muscle.name}</span>
                <Transition before={row.total} after={row.after} bands={settings.bands} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {plan && (
        <section className="panel">
          <p className="muted">{missingElbow ? t.finishNeedsElbow : t.planSaved}</p>
          <button className="button primary" disabled={missingElbow} onClick={finish}>{t.finishPlan}</button>
          <button className="button" onClick={() => setTemplate('save')}>{t.saveTemplate}</button>
          {savedName && <p className="muted" role="status">{t.templateSaved(savedName)}</p>}
          {!isStale && (
            <button className="button" onClick={() => window.confirm(t.discardConfirm) && discardPlan(plan.id)}>{t.discardPlan}</button>
          )}
        </section>
      )}

      {template === 'pick' && <TemplatePicker onPick={(picked) => applyTemplate(today, picked)} onClose={() => setTemplate(null)} />}
      {template === 'save' && <SaveTemplateSheet items={items} onSaved={setSavedName} onClose={() => setTemplate(null)} />}
      {picking && <ExercisePicker title={t.addExercise} onPick={(exercise) => add(exercise, DEFAULT_SETS)} onClose={() => setPicking(false)} />}
    </main>
  )
}
