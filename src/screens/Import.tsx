import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { ImportList } from '../components/ImportList'
import { TitleQuestion } from '../components/TitleQuestion'
import { db } from '../db/db'
import { importedKeys, importWorkouts, saveHevyMatch } from '../db/hevyImports'
import { t } from '../i18n/ca'
import { buildPreview, type ImportPreview, type TitleCount } from '../lib/hevy/buildPreview'
import { toLookup } from '../lib/hevy/map'
import { parseHevyCsv } from '../lib/hevy/parseCsv'
import { countedSets } from '../lib/weeklySets'
import type { Settings } from '../types'

const MAX_ERRORS_SHOWN = 20

interface Props {
  settings: Settings
  onDone: () => void
}

export function Import({ settings, onDone }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [message, setMessage] = useState<{ text: string; done?: boolean } | null>(null)
  const [saving, setSaving] = useState(false)

  const data = useLiveQuery(async () => ({
    hevyMap: await db.hevyMap.toArray(),
    exercises: new Map((await db.exercises.toArray()).map((e) => [e.id, e])),
    plans: await db.plans.where('status').equals('draft').toArray(),
    planWorkouts: await db.workouts.where('source').equals('plan').toArray(),
  }))
  if (!data) return null
  const lookup = toLookup(data.hevyMap)

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same file can be chosen again
    if (!file) return
    setPreview(null)
    setMessage(null)
    try {
      const parsed = parseHevyCsv(await file.text())
      if (parsed.missingColumns.length > 0) return setMessage({ text: t.notHevy(parsed.missingColumns) })
      setFileName(file.name)
      setPreview(buildPreview(parsed, await importedKeys(), data.hevyMap, data.exercises))
    } catch {
      setMessage({ text: t.readError })
    }
  }

  const weightUnit = settings.weightUnit === 'auto' ? (preview?.weightUnit ?? null) : settings.weightUnit

  const confirm = async () => {
    if (!preview) return
    setSaving(true)
    try {
      const added = await importWorkouts(fileName, preview.workouts, weightUnit)
      setPreview(null)
      setMessage({ text: t.importDone(added), done: true })
      window.scrollTo(0, 0)
    } catch {
      setMessage({ text: t.importFailed })
    } finally {
      setSaving(false)
    }
  }

  const questions = (title: string, body: string, items: TitleCount[], action?: ReactNode) =>
    items.length > 0 && (
      <section className="panel">
        <h2>{title}</h2>
        <p className="muted">{body}</p>
        <ul>
          {items.map((item) => (
            <TitleQuestion key={item.title} item={item} match={lookup(item.title)} exercises={data.exercises} />
          ))}
        </ul>
        {action}
      </section>
    )

  const asked = preview ? [...preview.unknown, ...preview.review, ...preview.needElbow] : []
  const withoutElbow = asked.filter(({ title }) => {
    const match = lookup(title)
    return match?.exerciseId && data.exercises.get(match.exerciseId)?.elbow && !match.defaultElbow
  }).length
  const newDates = new Set(preview?.workouts.map((w) => w.date))
  const replacesPlan =
    (settings.autoClosePlan && data.plans.some((p) => newDates.has(p.date))) ||
    data.planWorkouts.some((w) => !w.supersededBy && newDates.has(w.date))
  const toReview = preview?.review.flatMap(({ title }) => {
    const match = lookup(title)
    return match?.status === 'review' ? [match] : []
  })

  return (
    <main>
      <h1 className="screen-title">{t.importTitle}</h1>

      {message && (
        <div className="notice" role="status">
          <p>{message.text}</p>
          {message.done && <button className="button primary" onClick={onDone}>{t.seeDashboard}</button>}
        </div>
      )}

      {!preview && <p className="muted">{t.importHelp}</p>}
      <input ref={input} type="file" accept=".csv,text/csv,text/comma-separated-values,text/plain" hidden onChange={readFile} />
      <button className={`button ${preview || message?.done ? '' : 'primary'}`} onClick={() => input.current?.click()}>
        {preview ? t.chooseOther : t.chooseFile}
      </button>

      {preview && (
        <>
          <dl className="stats">
            <div><dd>{preview.workouts.length}</dd><dt>{t.previewWorkouts(preview.workouts.length)}</dt></div>
            <div><dd>{preview.exerciseCount}</dd><dt>{t.previewExercises(preview.exerciseCount)}</dt></div>
            <div><dd>{countedSets(preview.sets, settings)}</dd><dt>{t.previewValid}</dt></div>
            <div><dd>{preview.sets.warmup}</dd><dt>{t.previewWarmup}</dt></div>
          </dl>

          {preview.alreadyImported > 0 && <p className="muted">{t.alreadyImported(preview.alreadyImported)}</p>}
          {preview.repeatedInFile > 0 && <p className="muted">{t.repeatedInFile(preview.repeatedInFile)}</p>}
          {preview.sets.dropset > 0 && !settings.countDropset && <p className="muted">{t.dropsetsIgnored(preview.sets.dropset)}</p>}

          {replacesPlan && <p className="muted">{t.planReplaced}</p>}

          {preview.errors.length > 0 && (
            <details className="notice">
              <summary>{t.errorsTitle(preview.errors.length)}</summary>
              <ul>
                {preview.errors.slice(0, MAX_ERRORS_SHOWN).map((e) => (
                  <li key={e.row}>{t.rowError[e.reason](e.row, e.value)}</li>
                ))}
                {preview.errors.length > MAX_ERRORS_SHOWN && <li>…</li>}
              </ul>
            </details>
          )}

          {questions(t.unknownTitle, t.unknownBody, preview.unknown)}
          {questions(
            t.reviewTitle,
            t.reviewBody,
            preview.review,
            toReview && toReview.length > 1 && (
              <button className="button" onClick={() => db.transaction('rw', db.hevyMap, () => Promise.all(toReview.map((m) => saveHevyMatch({ ...m, status: 'ok' }))))}>
                {t.confirmAll}
              </button>
            ),
          )}
          {questions(t.elbowTitle, t.elbowBody, preview.needElbow)}

          {preview.ignored.length > 0 && (
            <details className="notice">
              <summary>{t.ignoredTitle(preview.ignored.length, preview.ignored.reduce((sum, item) => sum + item.sets, 0))}</summary>
              <p>{preview.ignored.map((item) => item.title).join(', ')}</p>
            </details>
          )}

          <div className="confirm-bar">
            {withoutElbow > 0 && <p>{withoutElbow === 1 ? t.pendingElbowWarningOne : t.pendingElbowWarning(withoutElbow)}</p>}
            <button className="button primary" disabled={saving} onClick={confirm}>
              {preview.workouts.length > 0 ? t.confirmImport(preview.workouts.length) : t.saveChanges}
            </button>
          </div>
        </>
      )}

      {!preview && <ImportList />}
    </main>
  )
}
