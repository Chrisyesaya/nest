import { describe, expect, test } from 'vitest'
import { periodSpending, spendingByDay } from './allowance'
import { categoryUsage } from './budget'
import { filterTransactions, groupByDate, TRANSFERS, uncategorized } from './filter'
import { category, transaction } from './fixtures'
import { monthReport } from './report'

const categories = [
  category({ id: 'makan', name: 'Makan & minum', monthlyLimit: 1_000_000 }),
  category({ id: 'kos', monthlyLimit: 1_500_000, isFixed: true }),
  category({ id: 'gaji', type: 'income' }),
]
const today = '2026-12-10'
const transactions = [
  transaction({ note: 'Nasi', amount: 30_000, categoryId: 'makan', date: '2026-12-01' }),
  transaction({ note: 'Kopi', amount: 20_000, categoryId: 'makan', date: '2026-12-10' }),
  transaction({ note: 'Kos', amount: 1_530_000, categoryId: 'kos', date: '2026-12-03' }),
  transaction({ note: 'Hadiah', amount: 50_000, date: '2026-12-04' }),
  transaction({ type: 'income', amount: 5_000_000, categoryId: 'gaji', date: '2026-12-01' }),
  transaction({ type: 'transfer', amount: 400_000, toAccountId: 'gopay', date: '2026-12-02' }),
  transaction({ note: 'Besok', amount: 70_000, categoryId: 'makan', date: '2026-12-11' }),
  transaction({ note: 'Lama', amount: 90_000, categoryId: 'makan', date: '2026-11-30' }),
]

test('laporan: masuk, keluar, dan rincian dari yang terbesar', () => {
  const { income, expense } = monthReport(categories, transactions, '2026-12', today)
  expect(income.total).toBe(5_000_000)
  expect(expense.total).toBe(1_630_000)
  expect(expense.rows.map(({ category, amount }) => [category?.id, amount])).toEqual([
    ['kos', 1_530_000],
    ['makan', 50_000],
    [undefined, 50_000],
  ])
})

test('laporan bulan lama tidak ikut berubah saat batas diubah', () => {
  const before = monthReport(categories, transactions, '2026-11', today).expense.total
  const raised = categories.map((item) => ({ ...item, monthlyLimit: 9_000_000 }))
  expect(before).toBe(90_000)
  expect(monthReport(raised, transactions, '2026-11', today).expense.total).toBe(before)
})

test('anggaran: pemakaian per kategori, tagihan terpisah, tanpa kategori tetap terlihat', () => {
  const { spending, bills, uncategorized } = categoryUsage(categories, transactions, today, 1)
  expect(spending.map(({ spent }) => spent)).toEqual([50_000])
  expect(bills.map(({ spent }) => spent)).toEqual([1_530_000])
  expect(uncategorized).toBe(50_000)
})

test('angka di Hari ini, Anggaran, dan Laporan saling cocok', () => {
  const { budget, remaining } = periodSpending(categories, transactions, today, 1)
  const perDay = spendingByDay(categories, transactions, today, 1)
  const { spending, bills, uncategorized } = categoryUsage(categories, transactions, today, 1)
  const all = [...spending, ...bills].reduce((sum, { spent }) => sum + spent, uncategorized)

  expect(perDay).toHaveLength(10)
  expect(perDay.reduce((sum, amount) => sum + amount, 0)).toBe(budget - remaining)
  expect(perDay[2]).toBe(30_000) // hanya kelebihan kos
  expect(all).toBe(monthReport(categories, transactions, '2026-12', today).expense.total)
})

test('dikelompokkan per tanggal tanpa ada yang hilang', () => {
  const sorted = transactions.toSorted((a, b) => b.date.localeCompare(a.date))
  const groups = groupByDate(sorted)
  expect(groups.flat()).toEqual(sorted)
  expect(groups).toHaveLength(new Set(transactions.map(({ date }) => date)).size)
})

describe('cari dan filter', () => {
  const find = (filter: object) =>
    filterTransactions(transactions, categories, {
      text: '',
      accountId: '',
      category: '',
      month: '',
      ...filter,
    }).map(({ note, type }) => note || type)

  test('tanpa filter menampilkan semuanya dari yang terbaru', () => {
    expect(find({})).toEqual(['Besok', 'Kopi', 'Hadiah', 'Kos', 'transfer', 'income', 'Nasi', 'Lama'])
  })
  test('catatan dan nama kategori ikut dicari', () => {
    expect(find({ text: ' KOPI ' })).toEqual(['Kopi'])
    expect(find({ text: 'minum' })).toEqual(['Besok', 'Kopi', 'Nasi', 'Lama'])
  })
  test('kategori dan bulan', () => {
    expect(find({ category: 'makan', month: '2026-12' })).toEqual(['Besok', 'Kopi', 'Nasi'])
    expect(find({ category: uncategorized('expense') })).toEqual(['Hadiah'])
    expect(find({ category: uncategorized('income') })).toEqual([])
    expect(find({ category: TRANSFERS })).toEqual(['transfer'])
  })
  test('akun tujuan transfer ikut ditemukan', () => {
    expect(find({ accountId: 'gopay' })).toEqual(['transfer'])
  })
})
