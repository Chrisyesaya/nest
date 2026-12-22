import { describe, expect, test } from 'vitest'
import { dailyAllowance, periodSpending, spendingByDay } from './allowance'
import { accountBalance, totalBalance, withBalance } from './balance'
import { categoryUsage } from './budget'
import { changes } from './changes'
import { toCsv } from './csv'
import { filterTransactions, TRANSFERS, uncategorized } from './filter'
import { accounts, category, transaction } from './fixtures'
import { monthReport } from './report'
import type { Category, LocalDate, NestData, Transaction } from './types'

/**
 * Audit hitungan: rumus PRD ditulis ulang di sini dengan cara lain yang sepolos mungkin, tanpa memakai
 * satu pun fungsi hitungan aplikasi, lalu dibandingkan pada ribuan data acak. Kesalahan yang sama hanya
 * lolos kalau dibuat dua kali dengan cara yang berbeda.
 */

const DAY = 86_400_000
const dayNumber = (date: LocalDate) => Date.parse(`${date}T00:00:00Z`) / DAY
const dateOf = (number: number) => new Date(number * DAY).toISOString().slice(0, 10)

/** Benar kalau di tanggal itu gajian: tanggalnya cocok, atau hari terakhir bulan yang lebih pendek. */
function isPayday(date: LocalDate, payday: number): boolean {
  const isLastOfMonth = dateOf(dayNumber(date) + 1).slice(8) === '01'
  return Number(date.slice(8)) === payday || (isLastOfMonth && Number(date.slice(8)) < payday)
}

/** Mundur sehari demi sehari sampai ketemu gajian, lalu maju sampai sehari sebelum gajian berikutnya. */
function daysOfPeriod(today: LocalDate, payday: number): LocalDate[] {
  let start = dayNumber(today)
  while (!isPayday(dateOf(start), payday)) start--
  const days = [dateOf(start)]
  for (let day = start + 1; !isPayday(dateOf(day), payday); day++) days.push(dateOf(day))
  return days
}

/** Belanja yang memotong jatah tiap hari. Untuk tagihan tetap, tiap rupiah dicek apakah batasnya sudah habis. */
function cutsPerDay({ categories, transactions, payday }: NestData, today: LocalDate): Map<LocalDate, number> {
  const room = new Map(categories.filter(({ isFixed }) => isFixed).map(({ id, monthlyLimit }) => [id, monthlyLimit ?? 0]))
  const cuts = new Map<LocalDate, number>()
  for (const day of daysOfPeriod(today, payday).filter((date) => date <= today)) {
    let cut = 0
    for (const { type, date, amount, categoryId } of transactions) {
      if (type !== 'expense' || date !== day) continue
      const covered = Math.min(room.get(categoryId ?? '') ?? 0, amount)
      if (covered > 0) room.set(categoryId!, room.get(categoryId!)! - covered)
      cut += amount - covered
    }
    cuts.set(day, cut)
  }
  return cuts
}

function expectedAllowance(data: NestData, today: LocalDate) {
  let budget = 0
  for (const { type, isFixed, monthlyLimit } of data.categories) {
    if (type === 'expense' && !isFixed && monthlyLimit) budget += monthlyLimit
  }
  if (budget === 0) return { status: 'no-budget' }
  const cuts = cutsPerDay(data, today)
  const spentToday = cuts.get(today)!
  const spentBefore = [...cuts.values()].reduce((total, cut) => total + cut, 0) - spentToday
  if (spentBefore + spentToday > budget) return { status: 'period-overspent', overspent: spentBefore + spentToday - budget }
  const daysLeft = daysOfPeriod(today, data.payday).filter((date) => date >= today).length
  const left = budget - spentBefore
  return { status: 'available', amount: (left - (left % daysLeft)) / daysLeft - spentToday }
}

function expectedBalances({ accounts, transactions }: NestData, today: LocalDate): Record<string, number> {
  const balances = Object.fromEntries(accounts.map(({ id, openingBalance }) => [id, openingBalance]))
  for (const { type, amount, date, accountId, toAccountId } of transactions) {
    if (date > today) continue
    balances[accountId]! += type === 'income' ? amount : -amount
    if (type === 'transfer') balances[toAccountId!]! += amount
  }
  return balances
}

// Acak tapi selalu sama tiap dijalankan, jadi kegagalan bisa diulang dari nomor seed-nya.
function randomFrom(seed: number) {
  let state = seed * 2_654_435_761
  return (max: number) => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) % max
  }
}
type Random = ReturnType<typeof randomFrom>

const pick = <Item>(random: Random, items: readonly Item[]) => items[random(items.length)]!

function randomCategories(random: Random): Category[] {
  const limit = () => pick(random, [null, 1, 50_000 + random(500_000), 1_000_000 + random(5_000_000)])
  return [
    category({ id: 'makan', monthlyLimit: limit() }),
    category({ id: 'transport', monthlyLimit: limit() }),
    category({ id: 'hadiah' }),
    category({ id: 'kos', monthlyLimit: limit(), isFixed: true }),
    category({ id: 'listrik', monthlyLimit: limit(), isFixed: true }),
    category({ id: 'gaji', type: 'income' }),
  ]
}

function randomTransaction(random: Random, from: LocalDate, days: number): Transaction {
  const type = pick(random, ['expense', 'expense', 'expense', 'income', 'transfer'] as const)
  const account = random(accounts.length)
  const expense = [null, 'makan', 'makan', 'transport', 'hadiah', 'kos', 'listrik']
  return transaction({
    type,
    amount: pick(random, [1, 999, 1_000 * (1 + random(200)), 1 + random(3_000_000)]),
    date: dateOf(dayNumber(from) + random(days)),
    accountId: accounts[account]!.id,
    toAccountId: type === 'transfer' ? accounts[(account + 1 + random(accounts.length - 1)) % accounts.length]!.id : null,
    categoryId: type === 'transfer' ? null : type === 'income' ? pick(random, [null, 'gaji']) : pick(random, expense),
  })
}

/** Termasuk akhir tahun, Februari biasa, dan Februari tahun kabisat. */
const STARTS = ['2026-12-01', '2027-02-01', '2028-02-01', '2028-07-15']

function forRandomData(count: number, check: (data: NestData, today: LocalDate, random: Random) => void) {
  for (let seed = 1; seed <= count; seed++) {
    const random = randomFrom(seed)
    const from = pick(random, STARTS)
    const data: NestData = {
      accounts,
      categories: randomCategories(random),
      transactions: Array.from({ length: random(80) }, () => randomTransaction(random, from, 100)),
      payday: 1 + random(31),
    }
    try {
      check(data, dateOf(dayNumber(from) + random(100)), random)
    } catch (error) {
      throw new Error(`seed ${seed}: ${error}`, { cause: error })
    }
  }
}

const total = (transactions: Transaction[]) => transactions.reduce((sum, { amount }) => sum + amount, 0)

describe('hasil aplikasi sama dengan hitungan ulang dari PRD', () => {
  test('jatah harian, termasuk lewat anggaran, tagihan yang berlebih, dan belum ada batas', () => {
    const seen = new Set<string>()
    forRandomData(3_000, (data, today) => {
      const expected = expectedAllowance(data, today)
      seen.add(expected.status)
      expect(dailyAllowance(data.categories, data.transactions, today, data.payday)).toEqual(expected)
    })
    expect([...seen].sort()).toEqual(['available', 'no-budget', 'period-overspent'])
  })

  test('belanja per hari di grafik', () => {
    forRandomData(1_000, (data, today) => {
      expect(spendingByDay(data.categories, data.transactions, today, data.payday)).toEqual([...cutsPerDay(data, today).values()])
    })
  })

  test('saldo tiap akun dan totalnya', () => {
    forRandomData(1_000, (data, today) => {
      const expected = expectedBalances(data, today)
      for (const account of accounts) {
        expect(accountBalance(account, data.transactions, today)).toBe(expected[account.id])
      }
      expect(totalBalance(accounts, data.transactions, today)).toBe(Object.values(expected).reduce((sum, balance) => sum + balance, 0))
    })
  })
})

describe('angka di semua layar saling cocok', () => {
  test('Hari ini dan Anggaran: sisa anggaran = batas dikurangi semua yang memotong jatah', () => {
    forRandomData(1_000, ({ categories, transactions, payday }, today) => {
      const { budget, remaining } = periodSpending(categories, transactions, today, payday)
      const usage = categoryUsage(categories, transactions, today, payday)
      const daily = usage.spending.reduce((sum, { spent }) => sum + spent, usage.uncategorized)
      const excess = usage.bills.reduce((sum, { spent, category }) => sum + Math.max(0, spent - (category.monthlyLimit ?? 0)), 0)
      expect(budget - remaining).toBe(daily + excess)
    })
  })

  test('Laporan dan Transaksi: tiap baris laporan sama dengan jumlah transaksi yang dibukanya', () => {
    forRandomData(500, ({ categories, transactions }, today) => {
      const month = today.slice(0, 7)
      const past = transactions.filter(({ date }) => date <= today)
      const report = monthReport(categories, transactions, month, today)
      for (const [type, { rows, total: all }] of [['expense', report.expense], ['income', report.income]] as const) {
        const filter = { text: '', accountId: '', month }
        for (const { category, amount } of rows) {
          expect(total(filterTransactions(past, categories, { ...filter, category: category?.id ?? uncategorized(type) }))).toBe(amount)
        }
        expect(rows.reduce((sum, { amount }) => sum + amount, 0)).toBe(all)
      }
    })
  })

  test('semua bulan di Laporan, ditambah saldo awal, sama dengan total saldo', () => {
    forRandomData(500, ({ categories, transactions }, today) => {
      const months = new Set(transactions.map(({ date }) => date.slice(0, 7)))
      let balance = accounts.reduce((sum, { openingBalance }) => sum + openingBalance, 0)
      for (const month of months) {
        const { income, expense } = monthReport(categories, transactions, month, today)
        balance += income.total - expense.total
      }
      expect(balance).toBe(totalBalance(accounts, transactions, today))
    })
  })

  test('CSV berisi semua transaksi, dan nominalnya kalau dijumlahkan sama', () => {
    forRandomData(200, ({ categories, transactions }) => {
      const [, ...rows] = toCsv(transactions, accounts, categories).trimEnd().split('\r\n')
      const amounts = rows.filter(Boolean).map((row) => Number(row.split(',')[2]))
      expect(amounts).toHaveLength(transactions.length)
      expect(amounts.reduce((sum, amount) => sum + amount, 0)).toBe(total(transactions))
    })
  })
})

describe('perubahan data tidak pernah menggeser angka lain', () => {
  test('menghapus kategori belanja tidak mengubah saldo dan pengeluaran, hanya anggarannya', () => {
    forRandomData(500, (data, today) => {
      const after = changes.deleteCategory(data, 'makan')
      const known = [null, ...after.categories.map(({ id }) => id)]
      expect(after.transactions.filter(({ categoryId }) => !known.includes(categoryId))).toEqual([])
      expect(totalBalance(accounts, after.transactions, today)).toBe(totalBalance(accounts, data.transactions, today))
      const month = today.slice(0, 7)
      expect(monthReport(after.categories, after.transactions, month, today).expense.total).toBe(
        monthReport(data.categories, data.transactions, month, today).expense.total,
      )
      expect(dailyAllowance(after.categories, after.transactions, today, data.payday)).toEqual(expectedAllowance(after, today))
    })
  })

  test('mencocokkan saldo satu akun tidak menyentuh akun lain, jatah, dan laporan', () => {
    forRandomData(500, (data, today, random) => {
      const target = pick(random, accounts)
      const balance = random(20_000_000) - 5_000_000
      const after = changes.saveAccount(data, withBalance(target, balance, data.transactions, today))
      const expected = { ...expectedBalances(data, today), [target.id]: balance }
      for (const account of after.accounts) expect(accountBalance(account, after.transactions, today)).toBe(expected[account.id])
      expect(after.transactions).toBe(data.transactions)
    })
  })

  test('pindah tanggal gajian lalu kembali lagi memberi jatah yang sama', () => {
    forRandomData(500, (data, today, random) => {
      const moved = changes.savePayday(data, 1 + random(31))
      expect(dailyAllowance(moved.categories, moved.transactions, today, moved.payday)).toEqual(expectedAllowance(moved, today))
      const back = changes.savePayday(moved, data.payday)
      expect(back).toEqual(data)
    })
  })
})

test('transfer tidak ikut jatah, Laporan, maupun Anggaran', () => {
  forRandomData(300, ({ categories, transactions, payday }, today) => {
    const without = transactions.filter(({ type }) => type !== 'transfer')
    expect(dailyAllowance(categories, transactions, today, payday)).toEqual(dailyAllowance(categories, without, today, payday))
    expect(categoryUsage(categories, transactions, today, payday)).toEqual(categoryUsage(categories, without, today, payday))
    const month = today.slice(0, 7)
    expect(monthReport(categories, transactions, month, today)).toEqual(monthReport(categories, without, month, today))
    const filter = { text: '', accountId: '', month: '', category: TRANSFERS }
    expect(filterTransactions(transactions, categories, filter)).toHaveLength(transactions.length - without.length)
  })
})

test('sepuluh tahun data tetap tepat sampai rupiah terakhir, dan jatahnya terhitung di bawah 50 milidetik', () => {
  const random = randomFrom(10)
  const data: NestData = {
    accounts,
    categories: randomCategories(randomFrom(3)),
    transactions: Array.from({ length: 20_000 }, () => randomTransaction(random, '2017-01-01', 3_650)),
    payday: 25,
  }
  const today = '2026-12-22'
  const expected = expectedBalances(data, today)
  for (const account of accounts) expect(accountBalance(account, data.transactions, today)).toBe(expected[account.id])

  const start = performance.now()
  const allowance = dailyAllowance(data.categories, data.transactions, today, data.payday)
  expect(performance.now() - start).toBeLessThan(50)
  expect(allowance).toEqual(expectedAllowance(data, today))
})
