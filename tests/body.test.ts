import { expect, it } from 'vitest'
import { buildMuscles } from '../src/db/seed'
import { rowsByZone, zoneOf } from '../src/lib/body'
import { BACK, BODY_ZONES, FRONT } from '../src/lib/bodyShapes'

const muscles = buildMuscles()

it('gives each of the 20 muscles its own zone, and draws every zone', () => {
  expect(new Set(muscles.map(zoneOf)).size).toBe(20)
  expect(muscles.every(zoneOf)).toBe(true)
  const drawn = new Set([...FRONT, ...BACK].map((shape) => shape.zone))
  expect([...drawn].sort()).toEqual([...BODY_ZONES].sort())
})

it('follows the zone chosen by the user, and shows the muscle with most sets if two share it', () => {
  const [chest, lats] = muscles
  const rows = [
    { muscle: chest!, total: 3 },
    { muscle: { ...lats!, bodyZone: 'chest' }, total: 5 },
    { muscle: { ...muscles[2]!, bodyZone: '' }, total: 9 },
  ]
  const zones = rowsByZone(rows, (row) => row.total)
  expect([...zones].map(([zone, row]) => [zone, row.total])).toEqual([['chest', 5]])
})
