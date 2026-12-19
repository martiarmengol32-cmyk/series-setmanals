import { useState } from 'react'
import type { DashboardRow } from '../hooks/useWeek'
import { t } from '../i18n/ca'
import { rowsByZone } from '../lib/body'
import { BACK, BASE, FRONT, type Shape } from '../lib/bodyShapes'
import type { Settings } from '../types'
import { bandStyle } from './bandStyle'

interface Props {
  rows: DashboardRow[]
  settings: Settings
  /** Paints the week as it would be after today's plan. */
  afterPlan: boolean
  onOpen?: (muscleId: string) => void
}

/** Front and back of the body, each muscle in the colour of its weekly sets. */
export function BodyMap({ rows, settings, afterPlan, onOpen }: Props) {
  const [side, setSide] = useState<'front' | 'back'>(settings.bodyView === 'back' ? 'back' : 'front')
  const both = settings.bodyView === 'both'
  const setsOf = (row: DashboardRow) => (afterPlan ? row.after : row.total)
  const zones = rowsByZone(rows, setsOf)
  const firstBand = Math.min(...settings.bands.map((band) => band.min))

  const half = (shapes: Shape[]) => (
    <>
      {BASE.map((d) => <path key={d} className="body-base" d={d} />)}
      {shapes.map(({ zone, d }) => {
        const row = zones.get(zone)
        const sets = row ? setsOf(row) || (settings.zeroNeutral ? 0 : firstBand) : 0
        return (
          <path
            key={d}
            className="body-zone"
            d={d}
            style={bandStyle(sets, settings.bands)}
            onClick={row && onOpen && (() => onOpen(row.muscle.id))}
          />
        )
      })}
    </>
  )
  const figure = (name: string, shapes: Shape[]) => (
    <figure>
      {/* The cards below hold the same information for screen readers and keyboards. */}
      <svg viewBox="16 6 168 414" role="img" aria-label={name}>
        {half(shapes)}
        <g transform="translate(200 0) scale(-1 1)">{half(shapes)}</g>
      </svg>
      <figcaption>{name}</figcaption>
    </figure>
  )

  return (
    <div className="body-map">
      <div className="body-figures">
        {(both || side === 'front') && figure(t.bodyFront, FRONT)}
        {(both || side === 'back') && figure(t.bodyBack, BACK)}
      </div>
      {!both && (
        <button className="button small" onClick={() => setSide(side === 'front' ? 'back' : 'front')}>
          {side === 'front' ? t.seeBack : t.seeFront}
        </button>
      )}
    </div>
  )
}
