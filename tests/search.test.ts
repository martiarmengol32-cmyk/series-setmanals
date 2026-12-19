import { expect, it } from 'vitest'
import { searchByName } from '../src/lib/search'

const list = ['Elevacions laterals', 'Dips en paral·leles', 'Tríceps a politja', 'Press de tríceps'].map((name) => ({ name }))
const find = (q: string) => searchByName(list, q).map((x) => x.name)

it('ignores accents, case, word order and the l·l dot', () => {
  expect(find('TRICEPS')).toEqual(['Tríceps a politja', 'Press de tríceps'])
  expect(find('politja trí')).toEqual(['Tríceps a politja'])
  expect(find('paralleles')).toEqual(['Dips en paral·leles'])
  expect(find('  ')).toHaveLength(4)
  expect(find('zzz')).toEqual([])
})
