import { addDays, countDays, payPeriod } from './date'
import type { Category, LocalDate, Transaction } from './types'

export type Allowance =
  /** Belum ada batas belanja, tampilkan ajakan mengisinya. */
  | { status: 'no-budget' }
  /** Anggaran sampai gajian berikutnya sudah lewat sebesar overspent. */
  | { status: 'period-overspent'; overspent: number }
  /** Jatah yang tersisa hari ini. Negatif berarti belanja hari ini melewati jatahnya. */
  | { status: 'available'; amount: number }

/** Jatah hari ini: sisa anggaran sebelum hari ini dibagi sisa hari, dikurangi belanja hari ini. */
export function dailyAllowance(
  categories: Category[],
  transactions: Transaction[],
  today: LocalDate,
  payday: number,
): Allowance {
  const { budget, remaining } = periodSpending(categories, transactions, today, payday)
  if (budget === 0) return { status: 'no-budget' }
  if (remaining < 0) return { status: 'period-overspent', overspent: -remaining }

  const spentToday = spendingByDay(categories, transactions, today, payday).at(-1) ?? 0
  const share = Math.floor((remaining + spentToday) / countDays({ start: today, end: payPeriod(today, payday).end }))
  return { status: 'available', amount: share - spentToday }
}

/** Anggaran belanja sejak gajian terakhir dan sisanya. Tagihan tetap tidak termasuk. */
export function periodSpending(
  categories: Category[],
  transactions: Transaction[],
  today: LocalDate,
  payday: number,
): { budget: number; remaining: number } {
  const budget = categories
    .filter((category) => category.type === 'expense' && !category.isFixed)
    .reduce((total, category) => total + (category.monthlyLimit ?? 0), 0)
  const spent = spendingAgainstBudget(categories, expensesInPeriod(transactions, today, payday))
  return { budget, remaining: budget - spent }
}

/** Belanja yang memotong jatah, dari hari gajian terakhir sampai hari ini. */
export function spendingByDay(
  categories: Category[],
  transactions: Transaction[],
  today: LocalDate,
  payday: number,
): number[] {
  const expenses = expensesInPeriod(transactions, today, payday)
  const { start } = payPeriod(today, payday)
  let spentBefore = 0
  return Array.from({ length: countDays({ start, end: today }) }, (_, index) => {
    const day = addDays(start, index)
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

/** Pengeluaran sejak gajian terakhir sampai hari ini. */
export function expensesInPeriod(
  transactions: Transaction[],
  today: LocalDate,
  payday: number,
): Transaction[] {
  const { start } = payPeriod(today, payday)
  return transactions.filter(
    ({ type, date }) => type === 'expense' && date >= start && date <= today,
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
