import { expect, test } from 'vitest'
import { dailyAllowance } from './allowance'
import { accountBalance, totalBalance } from './balance'
import { addDays, countDays, payPeriod } from './date'
import { accounts, category, transaction } from './fixtures'
import { addTransaction } from './transactions'
import type { Category, Transaction } from './types'

// Aturan yang harus benar untuk data apa pun, dicoba pada 500 set data acak.
// Seed tetap, jadi kegagalan selalu bisa diulang.

type Random = (max: number) => number

function randomFrom(seed: number): Random {
  let state = seed
  return (max) => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff
    return Math.floor((state / 0x80000000) * max)
  }
}

function randomTransaction(random: Random): Transaction {
  const type = (['expense', 'expense', 'income', 'transfer'] as const)[random(4)]!
  const from = random(accounts.length)
  const to = (from + 1 + random(accounts.length - 1)) % accounts.length
  return transaction({
    type,
    amount: 1 + random(400_000),
    date: addDays('2028-01-15', random(75)),
    accountId: accounts[from]!.id,
    toAccountId: type === 'transfer' ? accounts[to]!.id : null,
    categoryId: type === 'expense' ? [null, 'makan', 'hadiah', 'kos'][random(4)]! : null,
  })
}

function forRandomData(
  check: (data: {
    categories: Category[]
    transactions: Transaction[]
    today: string
    payday: number
    random: Random
  }) => void,
) {
  for (let seed = 1; seed <= 500; seed++) {
    const random = randomFrom(seed)
    check({
      categories: [
        category({ id: 'makan', monthlyLimit: 1 + random(6_000_000) }),
        category({ id: 'hadiah' }),
        category({ id: 'kos', monthlyLimit: random(1_000_000), isFixed: true }),
      ],
      transactions: Array.from({ length: random(40) }, () => randomTransaction(random)),
      today: addDays('2028-01-15', random(75)),
      payday: 1 + random(31),
      random,
    })
  }
}

const sum = (transactions: Transaction[], type: Transaction['type']) =>
  transactions.filter((item) => item.type === type).reduce((total, item) => total + item.amount, 0)

test('total saldo = saldo awal + pemasukan - pengeluaran, transfer tidak berpengaruh', () => {
  forRandomData(({ transactions, today }) => {
    const past = transactions.filter(({ date }) => date <= today)
    const opening = accounts.reduce((total, account) => total + account.openingBalance, 0)
    expect(totalBalance(accounts, transactions, today)).toBe(
      opening + sum(past, 'income') - sum(past, 'expense'),
    )
  })
})

test('mengubah lalu mengembalikan, atau menghapus, sama dengan tidak pernah terjadi', () => {
  forRandomData(({ categories, transactions, today, payday, random }) => {
    const extra = randomTransaction(random)
    const added = addTransaction(transactions, extra)
    const edited = added.map((item) => (item.id === extra.id ? { ...item, amount: 1 } : item))
    const restored = edited.map((item) => (item.id === extra.id ? extra : item))
    const deleted = edited.filter((item) => item.id !== extra.id)
    const results = (list: Transaction[]) => [
      dailyAllowance(categories, list, today, payday),
      ...accounts.map((account) => accountBalance(account, list, today)),
    ]
    expect(results(restored)).toEqual(results(added))
    expect(results(deleted)).toEqual(results(transactions))
  })
})

test('urutan data dan kiriman ganda tidak mengubah hasil', () => {
  forRandomData(({ categories, transactions, today, payday }) => {
    const resent = [...transactions, ...transactions].reduce(addTransaction, [] as Transaction[])
    const reversed = resent.toReversed()
    expect(dailyAllowance(categories, reversed, today, payday)).toEqual(
      dailyAllowance(categories, transactions, today, payday),
    )
    expect(totalBalance(accounts, reversed, today)).toBe(
      totalBalance(accounts, transactions, today),
    )
  })
})

test('transaksi masa depan tidak mengubah jatah dan saldo hari ini', () => {
  forRandomData(({ categories, transactions, today, payday }) => {
    const past = transactions.filter(({ date }) => date <= today)
    expect(dailyAllowance(categories, transactions, today, payday)).toEqual(
      dailyAllowance(categories, past, today, payday),
    )
    expect(totalBalance(accounts, transactions, today)).toBe(totalBalance(accounts, past, today))
  })
})

test('belanja sebesar jatah setiap hari sampai sebelum gajian menghabiskan anggaran, tepat', () => {
  forRandomData(({ categories, today, payday, random }) => {
    const period = payPeriod(today, payday)
    let day = period.start
    let spent: Transaction[] = []
    for (let left = countDays(period); left > 0; left--) {
      const allowance = dailyAllowance(categories, spent, day, payday)
      if (allowance.status !== 'available') throw new Error('jatah harus tersedia')
      expect(Number.isSafeInteger(allowance.amount)).toBe(true)
      expect(allowance.amount).toBeGreaterThanOrEqual(0)
      const amount = left === 1 ? allowance.amount : random(allowance.amount + 1)
      if (amount > 0) spent = [...spent, transaction({ amount, date: day, categoryId: 'makan' })]
      day = addDays(day, 1)
    }
    expect(sum(spent, 'expense')).toBe(categories[0]!.monthlyLimit)
  })
})

test('setiap rupiah belanja hari ini memotong jatah satu rupiah', () => {
  forRandomData(({ categories, transactions, today, payday }) => {
    const before = dailyAllowance(categories, transactions, today, payday)
    const after = dailyAllowance(categories, [...transactions, transaction({ amount: 1, date: today })], today, payday)
    if (before.status === 'available' && after.status === 'available') {
      expect(after.amount).toBe(before.amount - 1)
    } else if (before.status === 'period-overspent' && after.status === 'period-overspent') {
      expect(after.overspent).toBe(before.overspent + 1)
    } else {
      expect(after).toEqual({ status: 'period-overspent', overspent: 1 })
    }
  })
})
