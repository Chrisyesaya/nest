import { expect, test } from 'vitest'
import { formatRupiah, isValidAmount, parseAmount, parseBalance } from './rupiah'

test.each([
  ['25rb', 25_000],
  ['25 rb', 25_000],
  ['25ribu', 25_000],
  ['25k', 25_000],
  ['25RB', 25_000],
  ['2jt', 2_000_000],
  ['5,2jt', 5_200_000],
  ['5.2jt', 5_200_000],
  ['1,25 juta', 1_250_000],
  ['1,250jt', 1_250_000],
  ['0,5jt', 500_000],
  ['2,5rb', 2_500],
  ['25.000', 25_000],
  ['1.500.000', 1_500_000],
  ['25000', 25_000],
  ['Rp25.000', 25_000],
  ['Rp 25.000', 25_000],
  ['rp25rb', 25_000],
])('%s dibaca %d', (text, amount) => {
  expect(parseAmount(text)).toBe(amount)
})

test.each([
  ['', 'kosong'],
  ['kopi', 'bukan angka'],
  ['0', 'nol'],
  ['0rb', 'nol'],
  ['-25rb', 'negatif'],
  ['25,000', 'pecahan tanpa satuan'],
  ['2.50', 'pecahan tanpa satuan'],
  ['1.250jt', 'artinya bisa dua'],
  ['1,2345rb', 'lebih kecil dari satu rupiah'],
  ['1.00.000', 'pemisah ribuan salah'],
  ['08123456789', 'nomor telepon'],
  ['99999999999999999999', 'melewati batas presisi'],
])('"%s" ditolak: %s', (text) => {
  expect(parseAmount(text)).toBeNull()
})

test('desimal dikali satuan selalu tepat', () => {
  for (let hundredths = 1; hundredths <= 1000; hundredths++) {
    const text = `${Math.floor(hundredths / 100)},${String(hundredths % 100).padStart(2, '0')}jt`
    expect(parseAmount(text)).toBe(hundredths * 10_000)
  }
})

test.each([
  [0, 'Rp0'],
  [500, 'Rp500'],
  [82_000, 'Rp82.000'],
  [5_200_000, 'Rp5.200.000'],
  [-35_000, '-Rp35.000'],
])('%d ditulis %s', (amount, text) => {
  expect(formatRupiah(amount)).toBe(text)
})

test('nominal yang ditulis bisa dibaca lagi tanpa berubah', () => {
  for (const amount of [1, 999, 1_000, 25_000, 1_234_567, Number.MAX_SAFE_INTEGER]) {
    expect(parseAmount(formatRupiah(amount))).toBe(amount)
  }
})

test('nominal transaksi harus bulat dan lebih dari nol', () => {
  expect([1, 25_000].every(isValidAmount)).toBe(true)
  expect([0, -1, 1.5, NaN, Infinity].some(isValidAmount)).toBe(false)
})

test.each([
  ['0', 0],
  ['Rp0', 0],
  ['250rb', 250_000],
  ['-50rb', -50_000],
  ['-Rp35.000', -35_000],
  ['', null],
  ['-', null],
  ['banyak', null],
])('saldo %j dibaca %j', (text, balance) => {
  expect(parseBalance(text)).toBe(balance)
})
