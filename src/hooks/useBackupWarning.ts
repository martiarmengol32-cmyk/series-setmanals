import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { ts } from '../i18n/caSettings'
import type { Settings } from '../types'

const MAX_AGE_MS = 30 * 86_400_000

/** Text to show when the data has no recent backup, or undefined when all is well. */
export function useBackupWarning({ lastBackupAt }: Settings): string | undefined {
  const workouts = useLiveQuery(() => db.workouts.count())
  if (!workouts) return undefined
  if (!lastBackupAt) return ts.neverBackedUp
  return Date.now() - Date.parse(lastBackupAt) > MAX_AGE_MS ? ts.oldBackup : undefined
}
