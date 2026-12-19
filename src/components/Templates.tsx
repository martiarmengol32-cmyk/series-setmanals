import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db/db'
import { deleteTemplate, newTemplate, saveTemplate, type TemplateProblem } from '../db/templates'
import { setsLabel, t } from '../i18n/ca'
import { ts } from '../i18n/caSettings'
import type { PlanItem, Template } from '../types'
import { ExercisePicker } from './ExercisePicker'
import { PlanItemCard } from './PlanItemCard'
import { Sheet } from './Sheet'

export const useTemplates = () =>
  useLiveQuery(async () => (await db.templates.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'ca')))

const summary = ({ items }: Template) => `${ts.exercisesFound(items.length)} · ${setsLabel(items.reduce((sum, i) => sum + i.sets, 0))}`

export function TemplateList({ templates, onPick }: { templates: Template[]; onPick: (template: Template) => void }) {
  return (
    <ul className="rows">
      {templates.map((template) => (
        <li key={template.id}>
          <button className="row-button" onClick={() => onPick(template)}>
            <span>{template.name}<small>{summary(template)}</small></span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function TemplatePicker({ onPick, onClose }: { onPick: (template: Template) => void; onClose: () => void }) {
  const templates = useTemplates()
  return (
    <Sheet title={t.useTemplate} onClose={onClose}>
      {(close) => (
        <>
          <TemplateList templates={templates ?? []} onPick={(template) => { onPick(template); close() }} />
          <button className="button" onClick={close}>{t.close}</button>
        </>
      )}
    </Sheet>
  )
}

/** Asks for a name and saves the plan as a template. */
export function SaveTemplateSheet({ items, onSaved, onClose }: { items: PlanItem[]; onSaved: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [problem, setProblem] = useState<TemplateProblem | null>(null)
  return (
    <Sheet title={t.saveTemplate} onClose={onClose}>
      {(close) => (
        <form
          className="cards"
          onSubmit={async (event) => {
            event.preventDefault()
            const found = await saveTemplate(newTemplate(name, items))
            setProblem(found)
            if (found) return
            onSaved(name.trim())
            close()
          }}
        >
          <label>
            <small>{ts.name}</small>
            <input className="text" autoFocus placeholder={t.templateExample} value={name} onChange={(e) => { setName(e.target.value); setProblem(null) }} />
          </label>
          {problem && <p className="warning" role="alert">{ts.templateProblem(problem)}</p>}
          <button className="button primary" type="submit">{ts.save}</button>
          <button className="button" type="button" onClick={close}>{ts.cancel}</button>
        </form>
      )}
    </Sheet>
  )
}

const DEFAULT_SETS = 3

export function TemplateEditor({ template, isNew, onDuplicate, onClose }: { template: Template; isNew: boolean; onDuplicate: (copy: Template) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(template)
  const [problem, setProblem] = useState<TemplateProblem | null>(null)
  const [picking, setPicking] = useState(false)
  const exercises = useLiveQuery(async () => new Map((await db.exercises.toArray()).map((e) => [e.id, e])))
  if (!exercises) return null

  const editItems = (change: (items: PlanItem[]) => PlanItem[]) => {
    setProblem(null)
    setDraft((current) => ({ ...current, items: change(current.items) }))
  }
  const nextId = (items: PlanItem[]) => String(1 + Math.max(0, ...items.map((i) => Number(i.id))))

  return (
    <Sheet title={isNew ? ts.newTemplate : ts.editTemplate} onClose={onClose}>
      {(close) => (
        <>
          <label>
            <small>{ts.name}</small>
            <input className="text" placeholder={t.templateExample} value={draft.name} onChange={(e) => { setProblem(null); setDraft({ ...draft, name: e.target.value }) }} />
          </label>
          <ul className="plan-list">
            {draft.items.map((item) => (
              <PlanItemCard
                key={item.id}
                item={item}
                exercise={exercises.get(item.exerciseId)}
                removeLabel={t.removeExercise}
                onChange={(change) => editItems((items) => items.map((i) => (i.id === item.id ? change(i) : i)))}
                onRemove={() => editItems((items) => items.filter((i) => i.id !== item.id))}
              />
            ))}
          </ul>
          <button className="button" onClick={() => setPicking(true)}>{t.addExercise}</button>
          {problem && <p className="warning" role="alert">{ts.templateProblem(problem)}</p>}
          <button
            className="button primary"
            onClick={async () => {
              const found = await saveTemplate(draft)
              setProblem(found)
              if (!found) close()
            }}
          >
            {ts.save}
          </button>
          {!isNew && (
            <div className="question-actions">
              <button className="button small" onClick={() => onDuplicate(newTemplate(ts.copyOf(draft.name), draft.items))}>{ts.duplicate}</button>
              <button className="button small danger" onClick={() => { if (window.confirm(ts.deleteTemplateConfirm(template.name))) { void deleteTemplate(template.id); close() } }}>{ts.delete}</button>
            </div>
          )}
          <button className="button" onClick={close}>{ts.cancel}</button>
          {picking && (
            <ExercisePicker
              title={t.addExercise}
              onPick={(exercise) => editItems((items) => [...items, { id: nextId(items), exerciseId: exercise.id, sets: DEFAULT_SETS, elbow: null }])}
              onClose={() => setPicking(false)}
            />
          )}
        </>
      )}
    </Sheet>
  )
}
