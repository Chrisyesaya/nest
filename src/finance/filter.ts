import type { Category, Transaction } from './types'

export const UNCATEGORIZED = 'tanpa'

export type TransactionFilter = {
  text: string
  accountId: string
  /** id kategori, "transfer", atau UNCATEGORIZED. Kosong berarti semua. */
  category: string
  /** YYYY-MM. Kosong berarti semua. */
  month: string
}

/** Hasilnya urut dari tanggal terbaru, lalu yang terakhir dicatat. */
export function filterTransactions(
  transactions: Transaction[],
  categories: Category[],
  filter: TransactionFilter,
): Transaction[] {
  const text = filter.text.trim().toLowerCase()
  const nameOf = (id: string | null) => categories.find((category) => category.id === id)?.name ?? ''

  return transactions
    .filter(({ type, note, date, categoryId, accountId, toAccountId }) => {
      if (filter.month && !date.startsWith(filter.month)) return false
      if (filter.accountId && ![accountId, toAccountId].includes(filter.accountId)) return false
      if (filter.category === 'transfer' && type !== 'transfer') return false
      if (filter.category === UNCATEGORIZED && (type === 'transfer' || categoryId !== null)) return false
      if (
        filter.category &&
        ![UNCATEGORIZED, 'transfer', categoryId].includes(filter.category)
      ) {
        return false
      }
      const words = `${note} ${type === 'transfer' ? 'transfer' : nameOf(categoryId)}`
      return words.toLowerCase().includes(text)
    })
    .sort((a, b) => b.date.localeCompare(a.date) || compareNewest(a, b))
}

export function compareNewest(a: Transaction, b: Transaction): number {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt)
}
