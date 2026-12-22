import { daysLeftInMonth, isSameMonth } from './date'
import type { Category, LocalDate, Transaction } from './types'

export type Allowance =
  /** Belum ada batas belanja, tampilkan ajakan mengisinya. */
  | { status: 'no-budget' }
  /** Anggaran sebulan sudah lewat sebesar overspent. */
  | { status: 'month-overspent'; overspent: number }
  /** Jatah yang tersisa hari ini. Negatif berarti belanja hari ini melewati jatahnya. */
  | { status: 'available'; amount: number }

/** Jatah hari ini: sisa anggaran sebelum hari ini dibagi sisa hari, dikurangi belanja hari ini. */
export function dailyAllowance(
  categories: Category[],
  transactions: Transaction[],
  today: LocalDate,
): Allowance {
  const budget = spendingBudget(categories)
  if (budget === 0) return { status: 'no-budget' }

  const spentThisMonth = transactions.filter(
    (transaction) =>
      transaction.type === 'expense' &&
      isSameMonth(transaction.date, today) &&
      transaction.date <= today,
  )
  const spentSoFar = spendingAgainstBudget(categories, spentThisMonth)
  if (spentSoFar > budget) return { status: 'month-overspent', overspent: spentSoFar - budget }

  const spentBefore = spendingAgainstBudget(
    categories,
    spentThisMonth.filter((transaction) => transaction.date < today),
  )
  const share = Math.floor((budget - spentBefore) / daysLeftInMonth(today))
  return { status: 'available', amount: share - (spentSoFar - spentBefore) }
}

/** Jumlah batas semua kategori belanja, tanpa tagihan tetap. */
function spendingBudget(categories: Category[]): number {
  return categories
    .filter((category) => category.type === 'expense' && !category.isFixed)
    .reduce((total, category) => total + (category.monthlyLimit ?? 0), 0)
}

/** Pengeluaran yang memotong jatah. Dari tagihan tetap, hanya kelebihan atas batasnya. */
function spendingAgainstBudget(categories: Category[], expenses: Transaction[]): number {
  const total = sumAmounts(expenses)
  const coveredByBills = categories
    .filter((category) => category.isFixed)
    .reduce((covered, bill) => {
      const paid = sumAmounts(expenses.filter((expense) => expense.categoryId === bill.id))
      return covered + Math.min(paid, bill.monthlyLimit ?? 0)
    }, 0)
  return total - coveredByBills
}

function sumAmounts(transactions: Transaction[]): number {
  return transactions.reduce((total, transaction) => total + transaction.amount, 0)
}
