import { useState } from 'react'
import { RestoreButton, Switch } from '../../components/fields'
import { DEFAULT_SETTINGS } from '../../config/defaults'
import { resetSettings, updateSettings } from '../../db/db'
import { ts } from '../../i18n/caSettings'
import { addBand, bandFor, removeBand, swapBandStyle, validateBands } from '../../lib/bands'
import type { Band, Settings } from '../../types'

const PREVIEW = Array.from({ length: 31 }, (_, sets) => sets)

const toNumber = (text: string) => (/^\d{1,3}$/.test(text.trim()) ? Number(text) : NaN)
const toText = (value: number | null) => (value === null || Number.isNaN(value) ? '' : String(value))

export function BandsPage({ settings }: { settings: Settings }) {
  // Edits live here first: they reach the database only while the bands are valid.
  const [bands, setBands] = useState(settings.bands)
  const problems = validateBands(bands)

  const change = (next: Band[]) => {
    setBands(next)
    if (validateBands(next).length === 0) void updateSettings({ bands: next })
  }
  const edit = (id: string, changes: Partial<Band>) => change(bands.map((b) => (b.id === id ? { ...b, ...changes } : b)))

  return (
    <>
      <div>
        <p className="muted">{ts.preview}</p>
        <div className="band-preview" aria-hidden="true">
          {PREVIEW.map((sets) => (
            <span key={sets} style={{ background: bandFor(sets, bands)?.color }}>
              {sets % 5 === 0 && <small>{sets}</small>}
            </span>
          ))}
        </div>
      </div>

      {problems.length > 0 && (
        <div className="notice warning" role="alert">
          <strong>{ts.unsaved}</strong>
          {problems.map((problem, i) => <p key={i}>{ts.bandProblem(problem)}</p>)}
        </div>
      )}

      <ul className="cards">
        {bands.map((band, i) => (
          <li key={band.id} className="question" role="group" aria-label={ts.bandName(band.min)}>
            <div className="band-row">
              <label>
                <small>{ts.from}</small>
                <input className="number" inputMode="numeric" value={toText(band.min)} onChange={(e) => edit(band.id, { min: toNumber(e.target.value) })} />
              </label>
              <label>
                <small>{ts.to}</small>
                <input
                  className="number"
                  inputMode="numeric"
                  placeholder="∞"
                  aria-description={ts.noLimit}
                  value={toText(band.max)}
                  onChange={(e) => edit(band.id, { max: e.target.value.trim() === '' ? null : toNumber(e.target.value) })}
                />
              </label>
              <label>
                <small>{ts.color}</small>
                <input type="color" value={band.color} onChange={(e) => edit(band.id, { color: e.target.value })} />
              </label>
            </div>
            <label>
              <small>{ts.label}</small>
              <input className="text" value={band.label} maxLength={20} onChange={(e) => edit(band.id, { label: e.target.value })} />
            </label>
            <div className="question-actions">
              <button className="button small" aria-label={ts.moveUp} disabled={i === 0} onClick={() => change(swapBandStyle(bands, i, i - 1))}>↑</button>
              <button className="button small" aria-label={ts.moveDown} disabled={i === bands.length - 1} onClick={() => change(swapBandStyle(bands, i, i + 1))}>↓</button>
              <button className="button small" disabled={bands.length === 1} onClick={() => change(removeBand(bands, band.id))}>{ts.removeBand}</button>
            </div>
          </li>
        ))}
      </ul>
      <button className="button" onClick={() => change(addBand(bands, `band-${Date.now()}`))}>{ts.addBand}</button>
      <p className="muted">{ts.bandsHelp}</p>

      <Switch label={ts.zeroNeutral} hint={ts.zeroNeutralHint} checked={settings.zeroNeutral} onChange={(zeroNeutral) => updateSettings({ zeroNeutral })} />
      <RestoreButton
        onRestore={() => {
          setBands(DEFAULT_SETTINGS.bands)
          return resetSettings(['bands', 'zeroNeutral'])
        }}
      />
    </>
  )
}
