import { normalize } from '../lib/search'
import type { DayString, PlanItem, Template } from '../types'
import { db } from './db'
import { draftPlan } from './plans'

export type TemplateProblem = 'name' | 'duplicate' | 'empty'

export const newTemplate = (name: string, items: PlanItem[]): Template => ({ id: `template-${Date.now()}`, name, items })

/** Saves a new or edited template. Returns what is wrong with it, or null once saved. */
export async function saveTemplate(draft: Template): Promise<TemplateProblem | null> {
  const template = { ...draft, name: draft.name.trim() }
  if (!template.name) return 'name'
  if (template.items.length === 0) return 'empty'
  return db.transaction('rw', db.templates, async () => {
    const name = normalize(template.name)
    if ((await db.templates.filter((x) => x.id !== template.id && normalize(x.name) === name).count()) > 0) return 'duplicate'
    await db.templates.put(template)
    return null
  })
}

export const deleteTemplate = (id: string) => db.templates.delete(id)

/** Adds every exercise of the template to today's plan, after the ones already there. */
export async function applyTemplate(today: DayString, template: Template): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    const plan = (await draftPlan()) ?? { id: `plan-${Date.now()}`, date: today, status: 'draft' as const, items: [] }
    const first = 1 + Math.max(0, ...plan.items.map((i) => Number(i.id)))
    const added = template.items.map((item, i) => ({ ...item, id: String(first + i) }))
    await db.plans.put({ ...plan, items: [...plan.items, ...added] })
  })
}
