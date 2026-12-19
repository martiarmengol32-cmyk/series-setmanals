import { planToWorkout } from '../lib/plan'
import type { DayString, Plan, PlanItem } from '../types'
import { db } from './db'

/** There is at most one draft at a time. */
export const draftPlan = (): Promise<Plan | undefined> => db.plans.where('status').equals('draft').first()

export async function addPlanItem(today: DayString, item: Omit<PlanItem, 'id'>): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    const plan = (await draftPlan()) ?? { id: `plan-${Date.now()}`, date: today, status: 'draft' as const, items: [] }
    const next = 1 + Math.max(0, ...plan.items.map((i) => Number(i.id)))
    await db.plans.put({ ...plan, items: [...plan.items, { ...item, id: String(next) }] })
  })
}

export async function updatePlanItem(planId: string, itemId: string, change: (item: PlanItem) => PlanItem): Promise<void> {
  await db.plans.where('id').equals(planId).modify((plan) => {
    plan.items = plan.items.map((item) => (item.id === itemId ? change(item) : item))
  })
}

export async function removePlanItem(planId: string, itemId: string): Promise<void> {
  await db.transaction('rw', db.plans, async () => {
    const plan = await db.plans.get(planId)
    if (!plan) return
    const items = plan.items.filter((item) => item.id !== itemId)
    await (items.length > 0 ? db.plans.put({ ...plan, items }) : db.plans.delete(planId))
  })
}

export const discardPlan = (planId: string) => db.plans.delete(planId)
export const movePlan = (planId: string, date: DayString) => db.plans.update(planId, { date })

/** Finishes the plan by hand: from now on it counts as a real workout. */
export async function completePlan(planId: string, title: string): Promise<void> {
  await db.transaction('rw', db.plans, db.workouts, db.exercises, async () => {
    const plan = await db.plans.get(planId)
    if (!plan || plan.status !== 'draft') return
    const exercises = await db.exercises.bulkGet(plan.items.map((i) => i.exerciseId))
    if (plan.items.some((item, i) => exercises[i]?.elbow && !item.elbow)) throw new Error('Elbow position missing')
    await db.workouts.put(planToWorkout(plan, title))
    await db.plans.update(planId, { status: 'done' })
  })
}

/** Undoes completePlan, unless another draft has been started meanwhile. */
export async function reopenPlan(planId: string): Promise<void> {
  await db.transaction('rw', db.plans, db.workouts, async () => {
    if (await draftPlan()) return
    await db.workouts.filter((w) => w.planId === planId).delete()
    await db.plans.update(planId, { status: 'draft' })
  })
}
