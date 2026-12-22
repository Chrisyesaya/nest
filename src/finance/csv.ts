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
      asText(nameOf(categories, categoryId)),
      asText(nameOf(accounts, accountId)),
      asText(nameOf(accounts, toAccountId)),
      asText(note),
    ])
  return [HEADER, ...rows].map((row) => `${row.map(escapeCell).join(',')}\r\n`).join('')
}

/** Tulisan yang diawali tanda ini dianggap rumus oleh Excel dan Google Sheets. */
function asText(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
}

function escapeCell(text: string): string {
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
