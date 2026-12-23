import { describe, expect, test } from 'vitest'
import { dailyAllowance } from './allowance'
import { accountBalance } from './balance'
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
  spent: null,
  spentId: 's',
}
const now = new Date('2026-12-22T03:00:00Z')
const check = (changes: Partial<FirstDraft> = {}, today = '2026-12-22') =>
  checkFirstData({ ...draft, ...changes }, categories, now, today)
const errorsOf = (changes: Partial<FirstDraft>) => {
  const result = check(changes)
  return result.ok ? {} : result.errors
}

test('baris kosong dilewati, saldo kosong berarti nol, tagihan tanpa nominal tidak dibuat', () => {
  const result = check()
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

describe('belanja sebelum memakai Nest', () => {
  test('memotong jatah pertama tanpa mengubah saldo yang diisi', () => {
    const result = check({ spent: 1_300_000 })
    if (!result.ok) throw new Error('harusnya sah')
    const { accounts, categories, transactions, payday } = result.data
    expect(transactions).toMatchObject([{ id: 's', type: 'expense', amount: 1_300_000, date: '2026-12-21', categoryId: null }])
    expect(accountBalance(accounts[0]!, transactions, '2026-12-22')).toBe(4_250_000)
    // Sisa 600.000 untuk 3 hari sampai gajian tanggal 25.
    expect(dailyAllowance(categories, transactions, '2026-12-22', payday)).toEqual({ status: 'available', amount: 200_000 })
  })
  test('isian yang tersembunyi di hari gajian tidak menghalangi, walaupun tidak terbaca', () => {
    expect(check({ spent: undefined }, '2026-12-25').ok).toBe(true)
    expect(check({ spent: undefined }).ok).toBe(false)
  })
  test('tidak dihitung kalau mulainya tepat di hari gajian', () => {
    const result = check({ spent: 1_300_000 }, '2026-12-25')
    expect(result.ok && result.data.transactions).toEqual([])
    expect(result.ok && result.data.accounts[0]!.openingBalance).toBe(4_250_000)
  })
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
      d: 'Tulis saldonya, misalnya 250000.',
    })
  })
  test('batas yang tidak terbaca dan tanggal gajian yang belum dipilih', () => {
    expect(errorsOf({ limits: { makan: undefined }, payday: null })).toEqual({
      makan: 'Tulis nominalnya, misalnya 500000.',
      payday: 'Pilih tanggal gajianmu.',
    })
    expect(errorsOf({ spent: undefined })).toEqual({ spent: 'Tulis nominalnya, misalnya 500000.' })
  })
})
