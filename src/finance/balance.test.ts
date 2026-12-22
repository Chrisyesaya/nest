import { expect, test } from 'vitest'
import { accountBalance, totalBalance, withBalance } from './balance'
import { accounts, transaction } from './fixtures'
import { saveById } from './changes'

const [bca, gopay] = accounts as [(typeof accounts)[0], (typeof accounts)[0]]
const today = '2026-12-10'

test('saldo awal dipakai kalau belum ada transaksi', () => {
  expect(accountBalance(bca, [], today)).toBe(5_000_000)
})

test('pemasukan menambah, pengeluaran mengurangi, akun lain tidak ikut berubah', () => {
  const transactions = [
    transaction({ type: 'income', amount: 5_200_000 }),
    transaction({ amount: 30_000 }),
  ]
  expect(accountBalance(bca, transactions, today)).toBe(10_170_000)
  expect(accountBalance(gopay, transactions, today)).toBe(200_000)
})

test('transfer memindahkan uang tanpa mengubah total saldo', () => {
  const transfer = transaction({ type: 'transfer', amount: 500_000, toAccountId: 'gopay' })
  expect(accountBalance(bca, [transfer], today)).toBe(4_500_000)
  expect(accountBalance(gopay, [transfer], today)).toBe(700_000)
  expect(totalBalance(accounts, [transfer], today)).toBe(totalBalance(accounts, [], today))
})

test('transaksi masa depan baru masuk saldo pada tanggalnya', () => {
  const later = [transaction({ amount: 100_000, date: '2026-12-11' })]
  expect(accountBalance(bca, later, today)).toBe(5_000_000)
  expect(accountBalance(bca, later, '2026-12-11')).toBe(4_900_000)
})

test('transaksi dari bulan dan tahun lalu tetap masuk saldo', () => {
  const old = [transaction({ amount: 100_000, date: '2025-01-01' })]
  expect(accountBalance(bca, old, today)).toBe(4_900_000)
})

test('saldo yang dicocokkan langsung sesuai, dan transaksinya tidak berubah', () => {
  const spent = [transaction({ amount: 300_000 }), transaction({ amount: 50_000, date: '2026-12-11' })]
  const matched = withBalance(bca, 4_650_000, spent, today)
  expect(accountBalance(matched, spent, today)).toBe(4_650_000)
  // Yang bertanggal besok tetap baru dipotong besok.
  expect(accountBalance(matched, spent, '2026-12-11')).toBe(4_600_000)
  expect(withBalance(bca, accountBalance(bca, spent, today), spent, today)).toEqual(bca)
})

test('transaksi yang terkirim dua kali hanya dihitung sekali', () => {
  const coffee = transaction({ amount: 25_000 })
  const once = saveById([], coffee)
  const twice = saveById(once, { ...coffee })
  expect(twice).toHaveLength(1)
  expect(accountBalance(bca, twice, today)).toBe(4_975_000)
})

test('dua transaksi yang isinya sama tapi id-nya beda dihitung dua-duanya', () => {
  const both = saveById([transaction({ amount: 25_000 })], transaction({ amount: 25_000 }))
  expect(accountBalance(bca, both, today)).toBe(4_950_000)
})
