import type { DayString } from '../../types'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export interface LocalDateTime {
  date: DayString
  time: string
}

function build(year: number, month: number, day: number, hour: number, minute: number): LocalDateTime | null {
  const check = new Date(Date.UTC(year, month - 1, day))
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || hour > 23 || minute > 59) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  return { date: `${year}-${pad(month)}-${pad(day)}`, time: `${pad(hour)}:${pad(minute)}` }
}

/**
 * Reads "14 Dec 2026, 21:41" or an ISO date. The clock time is taken as written (local time),
 * so no time zone is ever applied. Returns null when the text cannot be read.
 */
export function parseHevyDate(text: string): LocalDateTime | null {
  const value = text.trim()
  const hevy = /^(\d{1,2}) ([a-z]{3}) (\d{4}), (\d{1,2}):(\d{2})$/i.exec(value)
  if (hevy) {
    const month = MONTHS.indexOf(hevy[2]!.toLowerCase()) + 1
    return month === 0 ? null : build(+hevy[3]!, month, +hevy[1]!, +hevy[4]!, +hevy[5]!)
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value)
  return iso ? build(+iso[1]!, +iso[2]!, +iso[3]!, +iso[4]!, +iso[5]!) : null
}
