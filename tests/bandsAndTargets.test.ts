import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../src/config/defaults'
import { bandFor, validateBands } from '../src/lib/bands'
import { missingSets, sortByNeed, targetFor } from '../src/lib/targets'
import type { Band, Muscle } from '../src/types'

const { bands, targets } = DEFAULT_SETTINGS
const muscle = (id: string, extra: Partial<Muscle> = {}): Muscle => ({
  id, name: id, order: 0, priority: false, hidden: false, region: 'upper', ...extra,
})

describe('bands', () => {
  it('matches the default limits', () => {
    const ids = [0, 1, 5, 6, 7, 8, 12, 13, 22, 23, 60].map((v) => bandFor(v, bands)?.id)
    expect(ids).toEqual([undefined, 'low', 'low', 'near', 'near', 'good', 'good', 'priority', 'priority', 'excess', 'excess'])
    expect(bandFor(1, bands)?.color).toBe(bandFor(23, bands)?.color)
  })
  it('uses edited bands', () => {
    const edited: Band[] = [
      { id: 'a', min: 1, max: 9, color: '#111111', label: '' },
      { id: 'b', min: 10, max: null, color: '#222222', label: '' },
    ]
    expect([9, 10].map((v) => bandFor(v, edited)?.color)).toEqual(['#111111', '#222222'])
  })
  it('accepts the defaults in any order', () => {
    expect(validateBands(bands)).toEqual([])
    expect(validateBands([...bands].reverse())).toEqual([])
  })
  it('detects overlaps, gaps and open ends', () => {
    const b = (min: number, max: number | null): Band => ({ id: `${min}`, min, max, color: '#000000', label: '' })
    expect(validateBands([b(1, 6), b(6, null)])).toMatchObject([{ type: 'overlap', from: 6, to: 6 }])
    expect(validateBands([b(1, 5), b(8, null)])).toMatchObject([{ type: 'gap', from: 6, to: 7 }])
    expect(validateBands([b(3, null)])).toMatchObject([{ type: 'gap', from: 1, to: 2 }])
    expect(validateBands([b(1, 5)])).toMatchObject([{ type: 'gap', from: 6, to: null }])
    expect(validateBands([b(1, null), b(5, 8)])).toMatchObject([{ type: 'overlap' }])
    expect(validateBands([b(5, 2)])).toMatchObject([{ type: 'invalid' }])
    expect(validateBands([])).toMatchObject([{ type: 'gap', from: 1, to: null }])
  })
})

describe('targets', () => {
  const normal = muscle('n')
  const priority = muscle('p', { priority: true })
  it('computes the missing sets', () => {
    expect(missingSets(5, targetFor(normal, targets))).toBe(3)
    expect(missingSets(5, targetFor(priority, targets))).toBe(8)
    expect(missingSets(15, targetFor(priority, targets))).toBe(0)
    expect(missingSets(0, targetFor(normal, targets))).toBeNull()
  })
  it('uses edited targets, and a custom one wins', () => {
    const edited = { normal: 10, priority: 16 }
    expect(missingSets(5, targetFor(normal, edited))).toBe(5)
    expect(missingSets(5, targetFor(priority, edited))).toBe(11)
    expect(targetFor(muscle('c', { priority: true, customTarget: 6 }), edited)).toBe(6)
  })
  it('sorts by missing sets, with over-the-maximum muscles after those in need', () => {
    const rows = [
      { muscle: muscle('done'), total: 10, missing: 0 },
      { muscle: muscle('excess'), total: 25, missing: 0 },
      { muscle: muscle('near'), total: 7, missing: 1 },
      { muscle: muscle('low'), total: 2, missing: 6 },
    ]
    expect(sortByNeed(rows).map((r) => r.muscle.id)).toEqual(['low', 'near', 'done', 'excess'])
  })
})
