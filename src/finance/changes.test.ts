import { describe, expect, test } from 'vitest'
import { totalBalance } from './balance'
import { changes, isAccountUsed } from './changes'
import { accounts, category, transaction } from './fixtures'
import type { NestData } from './types'

const today = '2026-12-31'
const coffee = transaction({ id: 'kopi', amount: 25_000, categoryId: 'makan' })
const topUp = transaction({ id: 'isi', type: 'transfer', amount: 100_000, toAccountId: 'gopay' })
const data: NestData = {
  accounts,
  categories: [category({ id: 'makan', monthlyLimit: 1_000_000 })],
  transactions: [coffee, topUp],
  payday: 25,
}

describe('transaksi', () => {
  test('disimpan ulang dengan id yang sama tetap satu, dan memakai isi terakhir', () => {
    const { transactions } = changes.saveTransaction(data, { ...coffee, amount: 30_000 })
    expect(transactions.map(({ id, amount }) => [id, amount])).toEqual([['kopi', 30_000], ['isi', 100_000]])
  })
  test('dihapus lalu diurungkan mengembalikan data semula', () => {
    const undone = changes.saveTransaction(changes.deleteTransaction(data, 'isi'), topUp)
    expect(undone).toEqual(data)
  })
})

test('kategori yang dihapus membuat transaksinya tanpa kategori, saldonya tetap', () => {
  const changed = changes.deleteCategory(data, 'makan')
  expect(changed.categories).toEqual([])
  expect(changed.transactions[0]!.categoryId).toBeNull()
  expect(totalBalance(accounts, changed.transactions, today)).toBe(totalBalance(accounts, data.transactions, today))
})

describe('akun', () => {
  test('yang masih dipakai tidak bisa dihapus, termasuk sebagai tujuan transfer', () => {
    expect(isAccountUsed(data.transactions, 'gopay')).toBe(true)
    expect(() => changes.deleteAccount(data, 'gopay')).toThrow('masih punya transaksi')
  })
  test('yang belum dipakai bisa dihapus', () => {
    expect(changes.deleteAccount(data, 'tunai').accounts.map(({ id }) => id)).toEqual(['bca', 'gopay'])
  })
})

test('tidak ada perubahan yang mengubah data asalnya', () => {
  const before = structuredClone(data)
  changes.saveTransaction(data, { ...coffee, note: 'lain' })
  changes.deleteCategory(data, 'makan')
  changes.saveAccount(data, { ...accounts[0]!, name: 'Lain' })
  changes.savePayday(data, 1)
  expect(data).toEqual(before)
})
