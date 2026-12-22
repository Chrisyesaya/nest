import { describe, expect, test } from 'vitest'
import { accounts, category, transaction } from '../finance/fixtures'
import { fromAccount, fromCategory, fromTransaction, toAccount, toCategory, toTransaction } from './rows'

describe('bolak-balik ke database tidak mengubah apa pun', () => {
  test('akun', () => {
    for (const account of accounts) expect(toAccount(fromAccount(account))).toEqual(account)
  })
  test('kategori', () => {
    const food = category({ id: 'makan', monthlyLimit: 1_900_000, keywords: ['kopi', 'nasi'] })
    const rent = category({ id: 'kos', isFixed: true })
    for (const item of [food, rent]) expect(toCategory(fromCategory(item))).toEqual(item)
  })
  test('transaksi', () => {
    const coffee = transaction({ note: 'Kopi', categoryId: 'makan' })
    const topUp = transaction({ type: 'transfer', toAccountId: 'gopay', amount: Number.MAX_SAFE_INTEGER })
    for (const item of [coffee, topUp]) expect(toTransaction(fromTransaction(item))).toEqual(item)
  })
})

test('waktu dari database memakai format yang sama dengan perangkat', () => {
  const row = { ...fromTransaction(transaction({})), created_at: '2026-12-22T22:50:00.5+07:00' }
  expect(toTransaction(row).createdAt).toBe('2026-12-22T15:50:00.500Z')
})
