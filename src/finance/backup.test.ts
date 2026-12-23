import { describe, expect, test } from 'vitest'
import { createDemoData } from '../demo/demoData'
import { checkData, readBackup, toBackup } from './backup'
import { accounts, category, transaction } from './fixtures'
import type { NestData } from './types'

const SAVED_AT = '2026-12-23T10:00:00.000Z'
const data: NestData = {
  payday: 25,
  accounts,
  categories: [
    category({ id: 'makan', monthlyLimit: 1_000_000, keywords: ['kopi'] }),
    category({ id: 'gaji', type: 'income' }),
  ],
  transactions: [
    transaction({ id: 'kopi', categoryId: 'makan', note: 'Kopi "susu"\n<b>' }),
    transaction({ id: 'pindah', type: 'transfer', toAccountId: 'gopay' }),
    transaction({ id: 'lama' }),
  ],
}

/** Mengganti satu isian pada satu baris. */
const broken = (list: 'accounts' | 'categories' | 'transactions', change: object) => ({
  ...data,
  [list]: data[list].map((item, index) => (index === 0 ? { ...item, ...change } : item)),
})

test('cadangan yang dipulihkan sama persis dengan aslinya', () => {
  expect(readBackup(toBackup(data, SAVED_AT))).toEqual({ ok: true, savedAt: SAVED_AT, data })
  const demo = createDemoData('2026-12-23')
  expect(readBackup(toBackup(demo, SAVED_AT))).toEqual({ ok: true, savedAt: SAVED_AT, data: demo })
})

test('isian yang tidak dikenal tidak ikut dibawa', () => {
  expect(checkData({ ...broken('accounts', { __admin: true }), lain: 1 })).toEqual(data)
})

test.each([
  ['bukan JSON', 'Tanggal,Jenis\r\n', 'bukan cadangan Nest'],
  ['kosong', '', 'bukan cadangan Nest'],
  ['JSON dari aplikasi lain', '{"app":"Timeminder","version":1}', 'bukan cadangan Nest'],
  ['null', 'null', 'bukan cadangan Nest'],
  ['versi yang lebih baru', '{"app":"Nest","version":2}', 'lebih baru'],
  ['tanpa data', '{"app":"Nest","version":1}', 'rusak'],
  ['terpotong isinya', JSON.stringify({ app: 'Nest', version: 1, savedAt: SAVED_AT, data: { payday: 1 } }), 'rusak'],
])('berkas %s ditolak dengan alasannya', (_, text, reason) => {
  const result = readBackup(text)
  expect(result.ok).toBe(false)
  expect(!result.ok && result.reason).toContain(reason)
})

describe('data yang tidak sah ditolak seluruhnya', () => {
  test.each([
    ['gajian tanggal 32', { ...data, payday: 32 }],
    ['nama akun kosong', broken('accounts', { name: ' ' })],
    ['saldo berupa teks', broken('accounts', { openingBalance: '5000' })],
    ['saldo dengan desimal', broken('accounts', { openingBalance: 0.5 })],
    ['id ganda', broken('accounts', { id: 'gopay' })],
    ['akun yang masih dipakai hilang', { ...data, accounts: data.accounts.slice(1) }],
    ['batas nol', broken('categories', { monthlyLimit: 0 })],
    ['kategori yang dipakai pengeluaran berubah jenis', broken('categories', { type: 'income', monthlyLimit: null })],
    ['nominal nol', broken('transactions', { amount: 0 })],
    ['nominal terlalu besar untuk dihitung tepat', broken('transactions', { amount: 2 ** 53 })],
    ['tanggal yang tidak ada', broken('transactions', { date: '2026-02-29' })],
    ['catatan terlalu panjang', broken('transactions', { note: 'a'.repeat(201) })],
    ['kategori yang tidak ada', broken('transactions', { categoryId: 'ngawur' })],
    ['pengeluaran yang punya akun tujuan', broken('transactions', { toAccountId: 'gopay' })],
    ['transfer ke akun yang sama', broken('transactions', { type: 'transfer', categoryId: null, toAccountId: 'bca' })],
    ['daftar yang bukan daftar', { ...data, transactions: {} }],
  ])('%s', (_, value) => expect(checkData(value)).toBeNull())
})
