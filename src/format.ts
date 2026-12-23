import { addDays } from './finance/date'
import type { Account, Category, LocalDate, Transaction } from './finance/types'

const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'UTC' })

const dayFormat = formatter({ weekday: 'short', day: 'numeric', month: 'short' })
const dayWithYearFormat = formatter({ day: 'numeric', month: 'short', year: 'numeric' })
const shortDateFormat = formatter({ day: 'numeric', month: 'short' })
const monthFormat = formatter({ month: 'long', year: 'numeric' })

const asUtc = (date: LocalDate) => new Date(`${date}T00:00:00Z`)

export function formatDay(date: LocalDate, today: LocalDate): string {
  if (date === today) return 'Hari ini'
  if (date === addDays(today, -1)) return 'Kemarin'
  const isThisYear = date.slice(0, 4) === today.slice(0, 4)
  return (isThisYear ? dayFormat : dayWithYearFormat).format(asUtc(date))
}

/** "25 Nov", tanpa nama hari. */
export function formatShortDate(date: LocalDate): string {
  return shortDateFormat.format(asUtc(date))
}

/** "25 Nov 2026". */
export function formatFullDate(date: LocalDate): string {
  return dayWithYearFormat.format(asUtc(date))
}

/** month ditulis YYYY-MM. */
export function formatMonth(month: string): string {
  return monthFormat.format(asUtc(`${month}-01`))
}

const TYPE_NAMES = { expense: 'Pengeluaran', income: 'Pemasukan', transfer: 'Transfer' }

export function transactionTitle({ note, type }: Transaction): string {
  return note || TYPE_NAMES[type]
}

/** "Makan & minum · GoPay", atau "BCA ke GoPay" untuk transfer. */
export function transactionDetail(
  { type, categoryId, accountId, toAccountId }: Transaction,
  accounts: Account[],
  categories: Category[],
): string {
  const accountName = (id: string | null) => accounts.find((account) => account.id === id)?.name
  if (type === 'transfer') return `${accountName(accountId)} ke ${accountName(toAccountId)}`
  const category = categories.find(({ id }) => id === categoryId)?.name ?? 'Tanpa kategori'
  return `${category} · ${accountName(accountId)}`
}
