import { useLiveQuery } from 'dexie-react-hooks'
import { Block, NumberField, RestoreButton } from '../../components/fields'
import { db, resetSettings, updateSettings } from '../../db/db'
import { clearCustomTargets } from '../../db/muscles'
import { ts } from '../../i18n/caSettings'
import type { Settings } from '../../types'

export function TargetsPage({ settings }: { settings: Settings }) {
  const { targets, maxSets } = settings
  const muscles = useLiveQuery(() => db.muscles.orderBy('order').toArray())

  return (
    <>
      <div className="fields">
        <NumberField label={ts.targetNormal} value={targets.normal} onChange={(n) => n && updateSettings({ targets: { ...targets, normal: n } })} />
        <NumberField label={ts.targetPriority} value={targets.priority} onChange={(n) => n && updateSettings({ targets: { ...targets, priority: n } })} />
        <NumberField label={ts.maxSets} hint={ts.maxSetsHint} value={maxSets} onChange={(n) => n && updateSettings({ maxSets: n })} />
      </div>
      <Block title={ts.customTargets} hint={ts.customTargetsHint}>
        <div className="fields">
          {muscles?.map((muscle) => (
            <NumberField
              key={muscle.id}
              optional
              label={muscle.name}
              value={muscle.customTarget}
              placeholder={String(muscle.priority ? targets.priority : targets.normal)}
              onChange={(customTarget) => db.muscles.update(muscle.id, { customTarget })}
            />
          ))}
        </div>
      </Block>
      <RestoreButton onRestore={() => Promise.all([resetSettings(['targets', 'maxSets']), clearCustomTargets()])} />
    </>
  )
}
