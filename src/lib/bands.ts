import type { Band } from '../types'

export function bandFor(sets: number, bands: Band[]): Band | undefined {
  if (sets <= 0) return undefined
  return bands.find((band) => sets >= band.min && (band.max === null || sets <= band.max))
}

export interface BandProblem {
  type: 'gap' | 'overlap' | 'invalid'
  from: number
  /** null means without end. */
  to: number | null
}

/** Bands must cover every whole number from 1 to infinity exactly once. */
export function validateBands(bands: Band[]): BandProblem[] {
  const invalid = bands.filter(
    (b) =>
      !Number.isInteger(b.min) || b.min < 1 || (b.max !== null && (!Number.isInteger(b.max) || b.max < b.min)),
  )
  if (invalid.length > 0) return invalid.map((b) => ({ type: 'invalid', from: b.min, to: b.max }))

  const problems: BandProblem[] = []
  let covered = 0 // highest number covered so far
  for (const band of [...bands].sort((a, b) => a.min - b.min)) {
    const max = band.max ?? Infinity
    if (band.min > covered + 1) {
      problems.push({ type: 'gap', from: covered + 1, to: band.min - 1 })
    } else if (band.min <= covered) {
      const end = Math.min(covered, max)
      problems.push({ type: 'overlap', from: band.min, to: end === Infinity ? null : end })
    }
    covered = Math.max(covered, max)
  }
  if (covered !== Infinity) problems.push({ type: 'gap', from: covered + 1, to: null })
  return problems
}

// Editing helpers. Each one keeps the bands contiguous if they already were.

const BAND_WIDTH = 5

/** Adds a band after the last one, which gets an upper limit to make room. */
export function addBand(bands: Band[], id: string): Band[] {
  const last = bands.at(-1)
  if (!last) return [{ id, min: 1, max: null, color: '#9aa5a0', label: '' }]
  const lastMax = last.max ?? last.min + BAND_WIDTH - 1
  return [...bands.slice(0, -1), { ...last, max: lastMax }, { id, min: lastMax + 1, max: null, color: '#9aa5a0', label: '' }]
}

/** Removes a band and gives its range to the previous one (or to the next, if it was the first). */
export function removeBand(bands: Band[], id: string): Band[] {
  const index = bands.findIndex((band) => band.id === id)
  const removed = bands[index]
  if (!removed || bands.length === 1) return bands
  return bands
    .map((band, i) => {
      if (i === index - 1) return { ...band, max: removed.max }
      if (index === 0 && i === 1) return { ...band, min: removed.min }
      return band
    })
    .filter((band) => band.id !== id)
}

/** Reorders by swapping colour and label. The ranges stay where they are. */
export function swapBandStyle(bands: Band[], a: number, b: number): Band[] {
  const first = bands[a]
  const second = bands[b]
  if (!first || !second) return bands
  const style = ({ color, label }: Band) => ({ color, label })
  return bands.map((band, i) => (i === a ? { ...band, ...style(second) } : i === b ? { ...band, ...style(first) } : band))
}
