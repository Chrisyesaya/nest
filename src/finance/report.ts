import { sumAmounts } from './allowance'
import type { Category, LocalDate, Transaction } from './types'

/** category null berarti tanpa kategori. */
export type ReportRow = { category: Category | null; amount: number }

type Side = { total: number; rows: ReportRow[] }

/** Uang masuk dan keluar dalam satu bulan (YYYY-MM), sampai hari ini. Transfer tidak dihitung. */
export function monthReport(
  categories: Category[],
  transactions: Transaction[],
  month: string,
  today: LocalDate,
): { income: Side; expense: Side } {
  const counted = transactions.filter(({ date }) => date.startsWith(month) && date <= today)

  const side = (type: Category['type']): Side => {
    const ofType = counted.filter((transaction) => transaction.type === type)
    const total = sumAmounts(ofType)
    const known: ReportRow[] = categories
      .filter((category) => category.type === type)
      .map((category) => ({
        category,
        amount: sumAmounts(ofType.filter(({ categoryId }) => categoryId === category.id)),
      }))
    const uncategorized = total - known.reduce((sum, { amount }) => sum + amount, 0)
    return {
      total,
      rows: [...known, { category: null, amount: uncategorized }]
        .filter(({ amount }) => amount > 0)
        .sort((a, b) => b.amount - a.amount),
    }
  }

  return { income: side('income'), expense: side('expense') }
}
