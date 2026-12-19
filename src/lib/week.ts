import type { DayString } from '../types'

const DAY_MS = 86_400_000

// Days are handled as UTC midnights internally, so daylight saving never shifts them.
const toUtc = (day: DayString): number => Date.parse(`${day}T00:00:00Z`)
const fromUtc = (ms: number): DayString => new Date(ms).toISOString().slice(0, 10)

/** Calendar day of a Date in the device's local time. */
export function toDayString(date: Date): DayString {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const addDays = (day: DayString, amount: number): DayString => fromUtc(toUtc(day) + amount * DAY_MS)

/** 0 = Sunday ... 6 = Saturday. */
export const weekdayOf = (day: DayString): number => new Date(toUtc(day)).getUTCDay()

export function weekStartOf(day: DayString, firstWeekday: number): DayString {
  return addDays(day, -((weekdayOf(day) - firstWeekday + 7) % 7))
}

/** Days left in the week, including today. */
export function daysLeft(today: DayString, weekStart: DayString): number {
  return 7 - Math.round((toUtc(today) - toUtc(weekStart)) / DAY_MS)
}
