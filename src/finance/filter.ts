import type { Category, Transaction } from './types'

/** Pilihan filter selain id kategori. */
export const TRANSFERS = 'transfer'
export const uncategorized = (type: Category['type']) => `tanpa-${type}`

export type TransactionFilter = {
  text: string
  accountId: string
  /** id kategori, TRANSFERS, atau uncategorized(type). Kosong berarti semua. */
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
      const group = type === 'transfer' ? TRANSFERS : (categoryId ?? uncategorized(type))
      if (filter.category && filter.category !== group) return false
      const words = `${note} ${type === 'transfer' ? 'transfer' : nameOf(categoryId)}`
      return words.toLowerCase().includes(text)
    })
    .sort((a, b) => b.date.localeCompare(a.date) || compareNewest(a, b))
}

/** Mengelompokkan daftar yang sudah urut tanggal. */
export function groupByDate(sorted: Transaction[]): Transaction[][] {
  const groups: Transaction[][] = []
  for (const transaction of sorted) {
    const current = groups.at(-1)
    if (current?.[0]?.date === transaction.date) current.push(transaction)
    else groups.push([transaction])
  }
  return groups
}

export function compareNewest(a: Transaction, b: Transaction): number {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt)
}
