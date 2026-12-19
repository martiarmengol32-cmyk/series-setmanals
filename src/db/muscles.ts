import { db } from './db'
import { buildMuscles } from './seed'

export async function reorderMuscles(ids: string[]): Promise<void> {
  await db.transaction('rw', db.muscles, () => Promise.all(ids.map((id, order) => db.muscles.update(id, { order }))))
}

/** Original names, order, regions, visibility and priorities. Custom targets belong to another block. */
export async function restoreMuscles(): Promise<void> {
  await db.transaction('rw', db.muscles, async () => {
    const current = new Map((await db.muscles.toArray()).map((m) => [m.id, m]))
    await db.muscles.bulkPut(
      buildMuscles().map((muscle) => {
        const customTarget = current.get(muscle.id)?.customTarget
        return customTarget === undefined ? muscle : { ...muscle, customTarget }
      }),
    )
  })
}

export async function clearCustomTargets(): Promise<void> {
  await db.muscles.toCollection().modify((muscle) => {
    delete muscle.customTarget
  })
}
