import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Block } from '../../components/fields'
import { Sheet } from '../../components/Sheet'
import { applyBackup, createBackup, deleteAllWorkouts, deleteEverything, parseBackup, type Backup } from '../../db/backup'
import { updateSettings } from '../../db/db'
import { useBackupWarning } from '../../hooks/useBackupWarning'
import { ts } from '../../i18n/caSettings'
import { shareFile } from '../../lib/shareFile'
import { toDayString } from '../../lib/week'
import type { Settings } from '../../types'

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('ca-ES', { dateStyle: 'medium' })
const formatBytes = (bytes: number) =>
  bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} kB` : `${(bytes / 1_000_000).toLocaleString('ca-ES', { maximumFractionDigits: 1 })} MB`

interface DeleteProps {
  title: string
  help: string
  onDelete: () => Promise<void>
  onClose: () => void
}

function DeleteSheet({ title, help, onDelete, onClose }: DeleteProps) {
  const [word, setWord] = useState('')
  return (
    <Sheet title={title} onClose={onClose}>
      {(close) => (
        <>
          <p>{help}</p>
          <label>
            <small>{ts.typeToConfirm}</small>
            <input className="text" value={word} autoComplete="off" autoCorrect="off" autoCapitalize="characters" onChange={(e) => setWord(e.target.value)} />
          </label>
          <button className="button danger" disabled={word.trim() !== ts.deleteWord} onClick={async () => { await onDelete(); close() }}>{title}</button>
          <button className="button" onClick={close}>{ts.cancel}</button>
        </>
      )}
    </Sheet>
  )
}

export function DataPage({ settings }: { settings: Settings }) {
  const input = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [deleting, setDeleting] = useState<'workouts' | 'all' | null>(null)
  const [usage, setUsage] = useState<number>()
  const warning = useBackupWarning(settings)

  useEffect(() => {
    void navigator.storage?.estimate?.().then((estimate) => setUsage(estimate.usage))
  }, [message])

  const exportBackup = async (kind: Backup['kind']) => {
    setMessage('')
    try {
      const now = new Date()
      const name = `series-${kind === 'full' ? 'copia' : 'ajustaments'}-${toDayString(now)}.json`
      const saved = await shareFile(name, JSON.stringify(await createBackup(kind, now)))
      if (saved && kind === 'full') await updateSettings({ lastBackupAt: now.toISOString() })
    } catch {
      setMessage(ts.exportFailed)
    }
  }

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setMessage('')
    try {
      const backup = parseBackup(await file.text())
      const date = formatDate(backup.exportedAt)
      const question = backup.kind === 'full' ? ts.importFullConfirm(date, backup.data.workouts.length) : ts.importSettingsConfirm(date)
      if (!window.confirm(question)) return
      await applyBackup(backup)
      setMessage(ts.importOk)
    } catch {
      setMessage(ts.importBad)
    }
  }

  return (
    <>
      {message && <p className="notice" role="status">{message}</p>}
      <Block title={ts.backupTitle} hint={ts.backupHelp}>
        {warning && <p className="warning">{warning}</p>}
        {settings.lastBackupAt && <p>{ts.lastBackup(formatDate(settings.lastBackupAt))}</p>}
        <button className="button primary" onClick={() => exportBackup('full')}>{ts.exportAll}</button>
        <button className="button" onClick={() => exportBackup('settings')}>{ts.exportSettings}</button>
        <p className="muted">{ts.settingsScope}</p>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={importBackup} />
        <button className="button" onClick={() => input.current?.click()}>{ts.importBackup}</button>
        {usage !== undefined && <p className="muted">{ts.usage(formatBytes(usage))}</p>}
      </Block>
      <Block title={ts.deleteTitle}>
        <button className="button danger" onClick={() => setDeleting('workouts')}>{ts.deleteWorkouts}</button>
        <button className="button danger" onClick={() => setDeleting('all')}>{ts.deleteAll}</button>
      </Block>
      {deleting && (
        <DeleteSheet
          title={deleting === 'all' ? ts.deleteAll : ts.deleteWorkouts}
          help={deleting === 'all' ? ts.deleteAllHelp : ts.deleteWorkoutsHelp}
          onDelete={async () => {
            await (deleting === 'all' ? deleteEverything() : deleteAllWorkouts())
            setMessage(ts.deleted)
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}
