import { describe, expect, test } from 'vitest'
import { checkFirstData, type FirstDraft } from './firstData'
import { category } from './fixtures'

const categories = [
  category({ id: 'makan' }),
  category({ id: 'hiburan' }),
  category({ id: 'kos', isFixed: true }),
  category({ id: 'internet', isFixed: true }),
  category({ id: 'gaji', type: 'income' }),
]
const draft: FirstDraft = {
  accounts: [
    { id: 'a', name: ' BCA ', balance: 4_250_000 },
    { id: 'b', name: 'Tunai', balance: null },
    { id: 'c', name: '', balance: null },
  ],
  payday: 25,
  limits: { makan: 1_900_000, kos: 1_500_000 },
}
const errorsOf = (changes: Partial<FirstDraft>) => {
  const result = checkFirstData({ ...draft, ...changes }, categories)
  return result.ok ? {} : result.errors
}

test('baris kosong dilewati, saldo kosong berarti nol, tagihan tanpa nominal tidak dibuat', () => {
  const result = checkFirstData(draft, categories)
  expect(result.ok && result.data.accounts).toEqual([
    { id: 'a', name: 'BCA', openingBalance: 4_250_000 },
    { id: 'b', name: 'Tunai', openingBalance: 0 },
  ])
  expect(result.ok && result.data.categories.map(({ id, monthlyLimit }) => [id, monthlyLimit])).toEqual([
    ['makan', 1_900_000],
    ['hiburan', null],
    ['kos', 1_500_000],
    ['gaji', null],
  ])
})

describe('yang salah ditunjukkan di isiannya', () => {
  test('tidak ada akun sama sekali', () => {
    expect(errorsOf({ accounts: [{ id: 'a', name: ' ', balance: null }] })).toEqual({ a: 'Isi minimal satu akun.' })
  })
  test('saldo tanpa nama, nama kembar, dan saldo yang tidak terbaca', () => {
    const accounts = [
      { id: 'a', name: '', balance: 50_000 },
      { id: 'b', name: 'BCA', balance: 0 },
      { id: 'c', name: 'bca ', balance: 0 },
      { id: 'd', name: 'Dana', balance: undefined },
    ]
    expect(errorsOf({ accounts })).toEqual({
      a: 'Isi nama akunnya.',
      c: 'Nama akun ini sudah ada.',
      d: 'Tulis saldonya, misalnya 250rb.',
    })
  })
  test('batas yang tidak terbaca dan tanggal gajian yang belum dipilih', () => {
    expect(errorsOf({ limits: { makan: undefined }, payday: null })).toEqual({
      makan: 'Tulis nominalnya, misalnya 500rb.',
      payday: 'Pilih tanggal gajianmu.',
    })
  })
})
