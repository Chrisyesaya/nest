import type { LocalDate } from './types'

/** Tanggal menurut jam perangkat. toISOString() tidak dipakai karena memakai UTC. */
export function toLocalDate(moment: Date): LocalDate {
  return formatParts(moment.getFullYear(), moment.getMonth() + 1, moment.getDate())
}

/** Benar hanya untuk tanggal yang memang ada, jadi 2026-02-29 ditolak. */
export function isValidDate(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && addDays(date, 0) === date
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const [year, month, day] = parts(date)
  const moved = new Date(Date.UTC(year, month - 1, day + days))
  return formatParts(moved.getUTCFullYear(), moved.getUTCMonth() + 1, moved.getUTCDate())
}

/** Sisa hari dalam bulan ini, termasuk hari ini. */
export function daysLeftInMonth(today: LocalDate): number {
  const [year, month, day] = parts(today)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return daysInMonth - day + 1
}

export function isSameMonth(a: LocalDate, b: LocalDate): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

function parts(date: LocalDate): [year: number, month: number, day: number] {
  const [year, month, day] = date.split('-').map(Number)
  return [year!, month!, day!]
}

function formatParts(year: number, month: number, day: number): LocalDate {
  return [String(year).padStart(4, '0'), pad(month), pad(day)].join('-')
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}
