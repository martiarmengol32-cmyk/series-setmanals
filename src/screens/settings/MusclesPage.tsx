import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState, type PointerEvent } from 'react'
import { RestoreButton, Segmented } from '../../components/fields'
import { PriorityStar } from '../../components/PriorityStar'
import { db } from '../../db/db'
import { reorderMuscles, restoreMuscles } from '../../db/muscles'
import { t } from '../../i18n/ca'
import { ts } from '../../i18n/caSettings'
import { zoneOf } from '../../lib/body'
import { BODY_ZONES } from '../../lib/bodyShapes'
import type { Muscle, Region } from '../../types'

const REGIONS: [Region, string][] = [
  ['upper', t.upperBody],
  ['lower', t.lowerBody],
]
const SCROLL_EDGE = 110
const SCROLL_STEP = 14

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const EYE = 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6z'

interface Drag {
  from: number
  to: number
  startY: number
  offset: number
}

function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

function MuscleEditor({ muscle }: { muscle: Muscle }) {
  const [name, setName] = useState(muscle.name)
  return (
    <div className="muscle-editor">
      <label>
        <small>{ts.name}</small>
        <input
          className="text"
          value={name}
          maxLength={40}
          onChange={(event) => {
            setName(event.target.value)
            const clean = event.target.value.trim()
            if (clean) void db.muscles.update(muscle.id, { name: clean })
          }}
          onBlur={() => !name.trim() && setName(muscle.name)}
        />
      </label>
      <Segmented label={ts.region} options={REGIONS} value={muscle.region} onChange={(region) => db.muscles.update(muscle.id, { region })} />
      <label className="field">
        <span>{ts.bodyZone}</span>
        <select value={zoneOf(muscle) ?? ''} onChange={(event) => db.muscles.update(muscle.id, { bodyZone: event.target.value })}>
          <option value="">{ts.noZone}</option>
          {BODY_ZONES.map((zone) => <option key={zone} value={zone}>{ts.zoneLabel(zone)}</option>)}
        </select>
      </label>
    </div>
  )
}

export function MusclesPage() {
  const muscles = useLiveQuery(() => db.muscles.orderBy('order').toArray())
  const [editing, setEditing] = useState<string | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const list = useRef<HTMLUListElement>(null)
  if (!muscles) return null

  const move = (from: number, to: number) => {
    if (from !== to && to >= 0 && to < muscles.length) void reorderMuscles(moved(muscles, from, to).map((m) => m.id))
  }

  // The rows stay in place while dragging. Only the dragged one follows the finger, and a line shows the target.
  const onMove = (event: PointerEvent) => {
    if (!drag || !list.current) return
    if (event.clientY < SCROLL_EDGE) window.scrollBy(0, -SCROLL_STEP)
    if (event.clientY > window.innerHeight - SCROLL_EDGE) window.scrollBy(0, SCROLL_STEP)
    const above = [...list.current.children].filter((row, i) => {
      const box = row.getBoundingClientRect()
      return i !== drag.from && event.clientY > box.top + box.height / 2
    }).length
    setDrag({ ...drag, to: above, offset: event.clientY + window.scrollY - drag.startY })
  }

  return (
    <>
      <p className="muted">{ts.musclesHelp}</p>
      <ul className="rows" ref={list}>
        {muscles.map((muscle, i) => {
          const isTarget = drag && i === drag.to && i !== drag.from
          return (
            <li
              key={muscle.id}
              className={`${drag?.from === i ? 'dragging' : ''} ${isTarget ? (drag.to > drag.from ? 'drop-after' : 'drop-before') : ''}`}
              style={drag?.from === i ? { transform: `translateY(${drag.offset}px)` } : undefined}
            >
              <div className="muscle-row">
                <button
                  className="icon-button handle"
                  aria-label={ts.drag(muscle.name)}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId)
                    setEditing(null)
                    setDrag({ from: i, to: i, startY: event.clientY + window.scrollY, offset: 0 })
                  }}
                  onPointerMove={onMove}
                  onPointerUp={() => {
                    if (drag) move(drag.from, drag.to)
                    setDrag(null)
                  }}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={(event) => {
                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
                    event.preventDefault()
                    move(i, event.key === 'ArrowUp' ? i - 1 : i + 1)
                  }}
                >
                  <Icon d="M5 8h14M5 12h14M5 16h14" />
                </button>
                <button className={`row-name ${muscle.hidden ? 'muted' : ''}`} aria-expanded={editing === muscle.id} aria-label={ts.edit(muscle.name)} onClick={() => setEditing(editing === muscle.id ? null : muscle.id)}>
                  {muscle.name}
                </button>
                <button className="icon-button" aria-label={muscle.hidden ? ts.show(muscle.name) : ts.hide(muscle.name)} onClick={() => db.muscles.update(muscle.id, { hidden: !muscle.hidden })}>
                  <Icon d={muscle.hidden ? `${EYE}M4 4l16 16` : EYE} />
                </button>
                <PriorityStar muscle={muscle} />
              </div>
              {editing === muscle.id && <MuscleEditor muscle={muscle} />}
            </li>
          )
        })}
      </ul>
      <RestoreButton confirm={ts.restoreMusclesConfirm} onRestore={restoreMuscles} />
    </>
  )
}
