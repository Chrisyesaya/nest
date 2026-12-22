import type { LocalDate, Period } from './types'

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

/** Banyaknya hari dalam rentang, termasuk hari pertama dan terakhir. */
export function countDays({ start, end }: Period): number {
  const utc = (date: LocalDate) => Date.parse(`${date}T00:00:00Z`)
  return (utc(end) - utc(start)) / 86_400_000 + 1
}

/**
 * Rentang dari gajian terakhir sampai sehari sebelum gajian berikutnya.
 * Gajian tanggal 31 jatuh di hari terakhir pada bulan yang lebih pendek.
 */
export function payPeriod(today: LocalDate, payday: number): Period {
  const [year, month] = parts(today)
  const paydayIn = (monthNumber: number) => {
    const lastDay = new Date(Date.UTC(year, monthNumber, 0))
    return formatParts(
      lastDay.getUTCFullYear(),
      lastDay.getUTCMonth() + 1,
      Math.min(payday, lastDay.getUTCDate()),
    )
  }
  const isPaid = paydayIn(month) <= today
  const start = paydayIn(isPaid ? month : month - 1)
  const next = paydayIn(isPaid ? month + 1 : month)
  return { start, end: addDays(next, -1) }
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
