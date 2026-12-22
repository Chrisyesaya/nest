import type { Account, Category, Transaction } from './types'

const HEADER = ['Tanggal', 'Jenis', 'Nominal', 'Kategori', 'Akun', 'Ke akun', 'Catatan']
const TYPE_NAMES = { expense: 'Pengeluaran', income: 'Pemasukan', transfer: 'Transfer' }

/**
 * Satu baris per transaksi, dari yang terlama. Tanggal dan nominal ditulis apa adanya
 * (2026-12-22 dan 25000), supaya bisa langsung diurutkan dan dihitung di spreadsheet.
 */
export function toCsv(transactions: Transaction[], accounts: Account[], categories: Category[]): string {
  const nameOf = (items: { id: string; name: string }[], id: string | null) =>
    items.find((item) => item.id === id)?.name ?? ''
  const rows = transactions
    .toSorted((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map(({ date, type, amount, categoryId, accountId, toAccountId, note }) => [
      date,
      TYPE_NAMES[type],
      String(amount),
      nameOf(categories, categoryId),
      nameOf(accounts, accountId),
      nameOf(accounts, toAccountId),
      note,
    ])
  return [HEADER, ...rows].map((row) => `${row.map(escapeCell).join(',')}\r\n`).join('')
}

function escapeCell(text: string): string {
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
