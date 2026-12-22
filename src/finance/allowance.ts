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
  const { budget, remaining } = monthlySpending(categories, transactions, today)
  if (budget === 0) return { status: 'no-budget' }
  if (remaining < 0) return { status: 'month-overspent', overspent: -remaining }

  const spentToday = spendingByDay(categories, transactions, today).at(-1) ?? 0
  const share = Math.floor((remaining + spentToday) / daysLeftInMonth(today))
  return { status: 'available', amount: share - spentToday }
}

/** Anggaran belanja bulan berjalan dan sisanya. Tagihan tetap tidak termasuk. */
export function monthlySpending(
  categories: Category[],
  transactions: Transaction[],
  today: LocalDate,
): { budget: number; remaining: number } {
  const budget = categories
    .filter((category) => category.type === 'expense' && !category.isFixed)
    .reduce((total, category) => total + (category.monthlyLimit ?? 0), 0)
  const spent = spendingAgainstBudget(categories, expensesThisMonth(transactions, today))
  return { budget, remaining: budget - spent }
}

/** Belanja yang memotong jatah, dari tanggal 1 sampai hari ini. */
export function spendingByDay(
  categories: Category[],
  transactions: Transaction[],
  today: LocalDate,
): number[] {
  const expenses = expensesThisMonth(transactions, today)
  const month = today.slice(0, 8)
  let spentBefore = 0
  return Array.from({ length: Number(today.slice(8)) }, (_, index) => {
    const day = month + String(index + 1).padStart(2, '0')
    // Dihitung dari jumlah berjalan, karena kelebihan tagihan baru muncul setelah batasnya lewat.
    const spentSoFar = spendingAgainstBudget(
      categories,
      expenses.filter(({ date }) => date <= day),
    )
    const spent = spentSoFar - spentBefore
    spentBefore = spentSoFar
    return spent
  })
}

export function expensesThisMonth(transactions: Transaction[], today: LocalDate): Transaction[] {
  return transactions.filter(
    ({ type, date }) => type === 'expense' && isSameMonth(date, today) && date <= today,
  )
}

export function sumAmounts(transactions: Transaction[]): number {
  return transactions.reduce((total, transaction) => total + transaction.amount, 0)
}

/** Dari tagihan tetap, hanya kelebihan atas batasnya yang memotong jatah. */
function spendingAgainstBudget(categories: Category[], expenses: Transaction[]): number {
  const coveredByBills = categories
    .filter((category) => category.isFixed)
    .reduce((covered, bill) => {
      const paid = sumAmounts(expenses.filter((expense) => expense.categoryId === bill.id))
      return covered + Math.min(paid, bill.monthlyLimit ?? 0)
    }, 0)
  return sumAmounts(expenses) - coveredByBills
}
