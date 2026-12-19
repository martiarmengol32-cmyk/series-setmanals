import { describe, expect, it } from 'vitest'
import { addDays, daysLeft, toDayString, weekStartOf } from '../src/lib/week'

describe('week', () => {
  it('puts a Sunday in the week that started the previous Monday', () => {
    expect(weekStartOf('2026-12-13', 1)).toBe('2026-12-07')
  })
  it('starts a new week on Monday', () => {
    expect(weekStartOf('2026-12-14', 1)).toBe('2026-12-14')
  })
  it('crosses New Year and daylight saving changes', () => {
    expect(weekStartOf('2027-01-01', 1)).toBe('2026-12-28')
    expect(addDays('2026-10-19', 7)).toBe('2026-10-26')
    expect(addDays('2026-03-23', 7)).toBe('2026-03-30')
  })
  it('supports other first days', () => {
    expect(weekStartOf('2026-12-19', 0)).toBe('2026-12-13')
    expect(weekStartOf('2026-12-19', 6)).toBe('2026-12-19')
  })
  it('counts the days left including today', () => {
    expect(daysLeft('2026-12-14', '2026-12-14')).toBe(7)
    expect(daysLeft('2026-12-19', '2026-12-14')).toBe(2)
    expect(daysLeft('2026-12-20', '2026-12-14')).toBe(1)
  })
  it('uses the local calendar day, also near midnight', () => {
    expect(toDayString(new Date(2026, 11, 14, 0, 5))).toBe('2026-12-14')
    expect(toDayString(new Date(2026, 11, 14, 23, 55))).toBe('2026-12-14')
  })
})
