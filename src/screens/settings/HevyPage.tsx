import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { ElbowSelector } from '../../components/ElbowSelector'
import { ExercisePicker } from '../../components/ExercisePicker'
import { Block, RestoreButton, Segmented, Switch } from '../../components/fields'
import { ImportList } from '../../components/ImportList'
import { Sheet } from '../../components/Sheet'
import { db, resetSettings, updateSettings } from '../../db/db'
import { applyElbowToImported, deleteHevyMatch, fillPendingElbows, restoreHevyMap, saveHevyMatch } from '../../db/hevyImports'
import { forgetDeletedHevy } from '../../db/workouts'
import { elbowLabel, t } from '../../i18n/ca'
import { ts } from '../../i18n/caSettings'
import { toLookup } from '../../lib/hevy/map'
import { searchByName } from '../../lib/search'
import type { Exercise, HevyMapEntry, Settings } from '../../types'
import { ExerciseEditor, newExercise } from './ExerciseEditor'

interface MatchSheetProps {
  match: HevyMapEntry
  exercise: Exercise | undefined
  onClose: () => void
}

function MatchSheet({ match, exercise, onClose }: MatchSheetProps) {
  const [picking, setPicking] = useState(false)
  const [message, setMessage] = useState('')
  const { hevyTitle, defaultElbow } = match

  return (
    <Sheet title={hevyTitle} subtitle={exercise?.name ?? (match.status === 'ignored' ? t.doesNotCount : ts.unmatchedStatus)} onClose={onClose}>
      {(close) => (
        <>
          <div className="question-actions">
            <button className="button small" onClick={() => setPicking(true)}>{exercise ? t.change : t.choose}</button>
            {match.status === 'review' && <button className="button small" onClick={() => saveHevyMatch({ ...match, status: 'ok' })}>{t.correct}</button>}
            {match.status !== 'ignored' && <button className="button small" onClick={() => saveHevyMatch({ hevyTitle, status: 'ignored' })}>{t.doesNotCount}</button>}
            <button className="button small" onClick={() => { void deleteHevyMatch(hevyTitle); close() }}>{ts.deleteMatch}</button>
          </div>
          {exercise?.elbow && (
            <div>
              <small>{ts.defaultElbow}</small>
              <ElbowSelector
                value={defaultElbow}
                onChange={async (elbow) => {
                  setMessage('')
                  await saveHevyMatch({ ...match, defaultElbow: elbow })
                  await fillPendingElbows()
                }}
              />
              {defaultElbow && (
                <button
                  className="button small spaced"
                  onClick={async () => window.confirm(ts.applyElbowConfirm) && setMessage(ts.elbowApplied(await applyElbowToImported(hevyTitle, defaultElbow)))}
                >
                  {ts.applyElbow}
                </button>
              )}
              <p className="muted" role="status">{message}</p>
            </div>
          )}
          <button className="button" onClick={close}>{t.close}</button>
          {picking && (
            <ExercisePicker title={hevyTitle} onClose={() => setPicking(false)} onPick={(picked) => saveHevyMatch({ hevyTitle, exerciseId: picked.id, status: 'ok' })} />
          )}
        </>
      )}
    </Sheet>
  )
}

function AddMatch({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [picking, setPicking] = useState(false)
  return (
    <Sheet title={ts.addMatch} onClose={onClose}>
      {(close) => (
        <>
          <label>
            <small>{ts.hevyName}</small>
            <input className="text" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <button className="button primary" disabled={!title.trim()} onClick={() => setPicking(true)}>{t.choose}</button>
          <button className="button" onClick={close}>{ts.cancel}</button>
          {picking && (
            <ExercisePicker
              title={title}
              onClose={() => setPicking(false)}
              onPick={(picked) => {
                void saveHevyMatch({ hevyTitle: title.trim(), exerciseId: picked.id, status: 'ok' })
                close()
              }}
            />
          )}
        </>
      )}
    </Sheet>
  )
}

export function HevyPage({ settings }: { settings: Settings }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [dialog, setDialog] = useState<'assign' | 'create' | 'add' | null>(null)
  const [openTitle, setOpenTitle] = useState<string | null>(null)
  const deletedCount = useLiveQuery(() => db.deletedHevy.count()) ?? 0
  const data = useLiveQuery(async () => ({
    map: (await db.hevyMap.toArray()).sort((a, b) => a.hevyTitle.localeCompare(b.hevyTitle)),
    exercises: new Map((await db.exercises.toArray()).map((e) => [e.id, e])),
    importedTitles: new Set((await db.workouts.where('source').equals('hevy').toArray()).flatMap((w) => w.entries.flatMap((e) => e.hevyTitle ?? []))),
  }))
  if (!data) return null

  const lookup = toLookup(data.map)
  const unmatched = [...data.importedTitles].filter((title) => (lookup(title)?.status ?? 'unmatched') === 'unmatched').sort()
  const chosen = selected.filter((title) => unmatched.includes(title))
  const opened = data.map.find((m) => m.hevyTitle === openTitle)
  const shown = searchByName(data.map.map((m) => ({ name: m.hevyTitle, match: m })), query)

  const assign = async (entry: Omit<HevyMapEntry, 'hevyTitle'>) => {
    await db.hevyMap.bulkPut(chosen.map((hevyTitle) => ({ hevyTitle, ...entry })))
    setSelected([])
  }
  const describe = (match: HevyMapEntry) => {
    const exercise = match.exerciseId ? data.exercises.get(match.exerciseId) : undefined
    if (!exercise) return match.status === 'ignored' ? t.doesNotCount : ts.unmatchedStatus
    return [
      exercise.name,
      exercise.elbow && match.defaultElbow && elbowLabel(match.defaultElbow),
      match.status === 'review' && ts.reviewStatus,
    ].filter(Boolean).join(' · ')
  }

  return (
    <>
      <Block title={ts.unmatchedTitle} hint={unmatched.length > 0 ? ts.unmatchedHelp : ts.unmatchedNone}>
        {unmatched.length > 0 && (
          <>
            <div className="fields">
              {unmatched.map((title) => (
                <label key={title} className="field check">
                  <input type="checkbox" checked={chosen.includes(title)} onChange={(e) => setSelected(e.target.checked ? [...chosen, title] : chosen.filter((x) => x !== title))} />
                  <span>{title}</span>
                </label>
              ))}
            </div>
            <div className="question-actions">
              <button className="button small" disabled={chosen.length === 0} onClick={() => setDialog('assign')}>{t.choose}</button>
              <button className="button small" disabled={chosen.length === 0} onClick={() => setDialog('create')}>{ts.createOwn}</button>
              <button className="button small" disabled={chosen.length === 0} onClick={() => assign({ status: 'ignored' })}>{t.doesNotCount}</button>
            </div>
          </>
        )}
      </Block>

      <Block title={ts.setTypes} hint={ts.setTypesHint}>
        <div className="fields">
          <Switch label={ts.failure} checked={settings.countFailure} onChange={(countFailure) => updateSettings({ countFailure })} />
          <Switch label={ts.dropset} checked={settings.countDropset} onChange={(countDropset) => updateSettings({ countDropset })} />
        </div>
      </Block>

      <Block title={ts.unit} hint={ts.unitHint}>
        <Segmented label={ts.unit} options={[['auto', ts.unitAuto], ['kg', 'kg'], ['lb', 'lb']]} value={settings.weightUnit} onChange={(weightUnit) => updateSettings({ weightUnit })} />
      </Block>

      <ImportList />
      {deletedCount > 0 && (
        <Block title={ts.deletedHevyTitle} hint={ts.deletedHevyHint(deletedCount)}>
          <button className="button" onClick={forgetDeletedHevy}>{ts.restoreDeletedHevy}</button>
        </Block>
      )}

      <Block title={ts.mapTitle}>
        <input className="search" type="search" placeholder={ts.searchHevy} aria-label={ts.searchHevy} autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="button" onClick={() => setDialog('add')}>{ts.addMatch}</button>
        <ul className="rows">
          {shown.map(({ match }) => (
            <li key={match.hevyTitle}>
              <button className="row-button" onClick={() => setOpenTitle(match.hevyTitle)}>
                <span>{match.hevyTitle}<small>{describe(match)}</small></span>
              </button>
            </li>
          ))}
        </ul>
      </Block>

      <RestoreButton confirm={ts.restoreHevyConfirm} onRestore={() => Promise.all([restoreHevyMap(), resetSettings(['countFailure', 'countDropset', 'weightUnit'])])} />

      {opened && <MatchSheet key={opened.hevyTitle} match={opened} exercise={opened.exerciseId ? data.exercises.get(opened.exerciseId) : undefined} onClose={() => setOpenTitle(null)} />}
      {dialog === 'add' && <AddMatch onClose={() => setDialog(null)} />}
      {dialog === 'assign' && <ExercisePicker title={chosen.join(', ')} onClose={() => setDialog(null)} onPick={(picked) => assign({ exerciseId: picked.id, status: 'ok' })} />}
      {dialog === 'create' && <ExerciseEditor isNew exercise={newExercise(chosen[0])} onClose={() => setDialog(null)} onSaved={(saved) => assign({ exerciseId: saved.id, status: 'ok' })} />}
    </>
  )
}
