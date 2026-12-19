import { useState } from 'react'
import { Block, RestoreButton, Segmented, Switch } from '../../components/fields'
import { TemplateEditor, TemplateList, useTemplates } from '../../components/Templates'
import { HISTORY_WEEKS } from '../../config/defaults'
import { newTemplate } from '../../db/templates'
import { resetSettings, updateSettings } from '../../db/db'
import { t, WEEKDAYS } from '../../i18n/ca'
import { ts } from '../../i18n/caSettings'
import type { BodyView, Settings, SortMode, Template, Theme } from '../../types'

interface Props {
  settings: Settings
}

export function PlanningPage({ settings }: Props) {
  const templates = useTemplates()
  const [editing, setEditing] = useState<{ template: Template; isNew: boolean } | null>(null)
  return (
    <>
      <Block title={ts.templates} hint={ts.templatesHint}>
        {templates && templates.length > 0 && <TemplateList templates={templates} onPick={(template) => setEditing({ template, isNew: false })} />}
        <button className="button" onClick={() => setEditing({ template: newTemplate('', []), isNew: true })}>{ts.newTemplate}</button>
      </Block>
      {editing && (
        <TemplateEditor
          key={editing.template.id}
          {...editing}
          onDuplicate={(copy) => setEditing({ template: copy, isNew: true })}
          onClose={() => setEditing(null)}
        />
      )}
      <Block title={t.whatsMissing}>
        <div className="fields">
          <Switch label={t.includeZero} checked={settings.includeZero} onChange={(includeZero) => updateSettings({ includeZero })} />
          <Switch label={ts.preferDone} checked={settings.preferDoneExercises} onChange={(preferDoneExercises) => updateSettings({ preferDoneExercises })} />
        </div>
        <p>{ts.perMuscle}</p>
        <Segmented label={ts.perMuscle} options={[[0, '0'], [1, '1'], [2, '2']]} value={settings.suggestionsPerMuscle} onChange={(n) => updateSettings({ suggestionsPerMuscle: n as 0 | 1 | 2 })} />
      </Block>
      <div className="fields">
        <Switch label={ts.autoClose} hint={ts.autoCloseHint} checked={settings.autoClosePlan} onChange={(autoClosePlan) => updateSettings({ autoClosePlan })} />
      </div>
      <RestoreButton onRestore={() => resetSettings(['includeZero', 'preferDoneExercises', 'suggestionsPerMuscle', 'autoClosePlan'])} />
    </>
  )
}

const THEMES = (['dark', 'light', 'system'] as Theme[]).map((id) => [id, ts.themeLabel(id)] as const)
export const SORTS = (['need', 'region', 'custom'] as SortMode[]).map((id) => [id, ts.sortLabel(id)] as const)

const BODY_VIEWS = (['both', 'front', 'back'] as BodyView[]).map((id) => [id, ts.bodyViewLabel(id)] as const)

export function DisplayPage({ settings }: Props) {
  return (
    <>
      <Block title={ts.theme}>
        <Segmented label={ts.theme} options={THEMES} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
      </Block>
      <Block title={ts.defaultSort}>
        <Segmented label={ts.defaultSort} options={SORTS} value={settings.sort} onChange={(sort) => updateSettings({ sort })} />
      </Block>
      <Block title={ts.bodyView}>
        <Segmented label={ts.bodyView} options={BODY_VIEWS} value={settings.bodyView} onChange={(bodyView) => updateSettings({ bodyView })} />
      </Block>
      <Block title={ts.historyWeeks}>
        <Segmented label={ts.historyWeeks} options={HISTORY_WEEKS.map((n) => [n, String(n)] as const)} value={settings.historyWeeks} onChange={(historyWeeks) => updateSettings({ historyWeeks })} />
      </Block>
      <div className="fields">
        <Switch label={ts.showBody} checked={settings.showBody} onChange={(showBody) => updateSettings({ showBody })} />
        <Switch label={ts.showMissing} checked={settings.showMissing} onChange={(showMissing) => updateSettings({ showMissing })} />
        <Switch label={ts.showBar} checked={settings.showBar} onChange={(showBar) => updateSettings({ showBar })} />
      </div>
      <RestoreButton onRestore={() => resetSettings(['theme', 'sort', 'showMissing', 'showBar', 'showBody', 'bodyView', 'historyWeeks'])} />
    </>
  )
}

export function WeekPage({ settings }: Props) {
  // Monday first in the list, whatever the setting is.
  const days = [1, 2, 3, 4, 5, 6, 0]
  return (
    <>
      <div className="fields">
        <label className="field">
          <span>{ts.firstDay}</span>
          <select value={settings.firstWeekday} onChange={(e) => updateSettings({ firstWeekday: Number(e.target.value) })}>
            {days.map((day) => <option key={day} value={day}>{WEEKDAYS[day]}</option>)}
          </select>
        </label>
      </div>
      <RestoreButton onRestore={() => resetSettings(['firstWeekday'])} />
    </>
  )
}

export function AboutPage() {
  const [message, setMessage] = useState('')
  const check = async () => {
    setMessage(ts.checking)
    try {
      const registration = await navigator.serviceWorker?.getRegistration()
      if (!registration) return setMessage(ts.updatesUnavailable)
      await registration.update()
      setMessage(registration.installing || registration.waiting ? ts.updating : ts.upToDate)
    } catch {
      setMessage(ts.updatesUnavailable)
    }
  }
  return (
    <>
      <div className="fields">
        <p className="field"><span>{ts.version}</span><span>{__APP_VERSION__}</span></p>
        <p className="field"><span>{ts.built}</span><span>{new Date(__BUILD_DATE__).toLocaleString('ca-ES', { dateStyle: 'medium', timeStyle: 'short' })}</span></p>
      </div>
      <button className="button" onClick={check}>{ts.checkUpdates}</button>
      <p className="muted" role="status">{message}</p>
    </>
  )
}
