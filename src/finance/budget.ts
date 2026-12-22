import { expensesInPeriod, sumAmounts } from './allowance'
import type { Category, LocalDate, Transaction } from './types'

export type CategoryUsage = { category: Category; spent: number }

/** Pemakaian tiap kategori sejak gajian terakhir, untuk layar Anggaran. */
export function categoryUsage(
  categories: Category[],
  transactions: Transaction[],
  today: LocalDate,
  payday: number,
): { spending: CategoryUsage[]; bills: CategoryUsage[]; uncategorized: number } {
  const expenses = expensesInPeriod(transactions, today, payday)
  const usage = categories
    .filter(({ type }) => type === 'expense')
    .map((category) => ({
      category,
      spent: sumAmounts(expenses.filter(({ categoryId }) => categoryId === category.id)),
    }))
  return {
    spending: usage.filter(({ category }) => !category.isFixed),
    bills: usage.filter(({ category }) => category.isFixed),
    uncategorized: sumAmounts(expenses) - usage.reduce((total, { spent }) => total + spent, 0),
  }
}
