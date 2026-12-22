import { describe, expect, test } from 'vitest'
import { dailyAllowance } from './allowance'
import { category, transaction } from './fixtures'

const food = category({ id: 'makan', monthlyLimit: 3_100_000 })
const rent = category({ id: 'kos', monthlyLimit: 1_500_000, isFixed: true })
const available = (amount: number) => ({ status: 'available', amount })

test('contoh PRD: Rp3.100.000 di bulan 31 hari memberi Rp100.000 per hari', () => {
  expect(dailyAllowance([food], [], '2026-12-01', 1)).toEqual(available(100_000))
})

test('contoh PRD: tanggal 1 terpakai Rp400.000, jatah tanggal 2 menjadi Rp90.000', () => {
  const spent = [transaction({ amount: 400_000, date: '2026-12-01' })]
  expect(dailyAllowance([food], spent, '2026-12-02', 1)).toEqual(available(90_000))
})

test('pengeluaran hari ini langsung memotong jatah hari ini', () => {
  const spent = [transaction({ amount: 25_000 })]
  expect(dailyAllowance([food], spent, '2026-12-01', 1)).toEqual(available(75_000))
})

test('belanja hari ini melewati jatah, tapi anggaran bulan masih ada', () => {
  const spent = [transaction({ amount: 150_000 })]
  expect(dailyAllowance([food], spent, '2026-12-01', 1)).toEqual(available(-50_000))
})

test('tagihan tetap tidak memotong jatah', () => {
  const spent = [transaction({ amount: 1_500_000, categoryId: 'kos' })]
  expect(dailyAllowance([food, rent], spent, '2026-12-01', 1)).toEqual(available(100_000))
})

test('kelebihan tagihan tetap memotong jatah pada hari terlewatinya', () => {
  const spent = [
    transaction({ amount: 1_000_000, categoryId: 'kos', date: '2026-12-01' }),
    transaction({ amount: 530_000, categoryId: 'kos', date: '2026-12-02' }),
  ]
  // Tanggal 2: 3.100.000 / 30 = 103.333, dikurangi kelebihan 30.000.
  expect(dailyAllowance([food, rent], spent, '2026-12-02', 1)).toEqual(available(73_333))
  // Tanggal 3: (3.100.000 - 30.000) / 29 = 105.862.
  expect(dailyAllowance([food, rent], spent, '2026-12-03', 1)).toEqual(available(105_862))
})

test('tanpa kategori, tanpa batas, dan tagihan tetap tanpa batas tetap memotong jatah', () => {
  const categories = [
    food,
    category({ id: 'hadiah' }),
    category({ id: 'listrik', isFixed: true }),
  ]
  const spent = [
    transaction({ amount: 10_000, categoryId: null }),
    transaction({ amount: 10_000, categoryId: 'hadiah' }),
    transaction({ amount: 10_000, categoryId: 'listrik' }),
  ]
  expect(dailyAllowance(categories, spent, '2026-12-01', 1)).toEqual(available(70_000))
})

test('pemasukan dan transfer tidak mengubah jatah', () => {
  const others = [
    transaction({ type: 'income', amount: 5_200_000 }),
    transaction({ type: 'transfer', amount: 500_000, toAccountId: 'gopay' }),
  ]
  expect(dailyAllowance([food], others, '2026-12-01', 1)).toEqual(available(100_000))
})

test('transaksi besok baru dihitung besok', () => {
  const spent = [transaction({ amount: 400_000, date: '2026-12-02' })]
  expect(dailyAllowance([food], spent, '2026-12-01', 1)).toEqual(available(100_000))
  expect(dailyAllowance([food], spent, '2026-12-02', 1)).toEqual(available(103_333 - 400_000))
})

test('anggaran sebulan yang habis menampilkan kelebihannya', () => {
  const spent = [transaction({ amount: 3_135_000 })]
  expect(dailyAllowance([food], spent, '2026-12-10', 1)).toEqual({
    status: 'period-overspent',
    overspent: 35_000,
  })
})

test('anggaran pas habis berarti sisa nol, bukan lewat', () => {
  const spent = [transaction({ amount: 3_100_000 })]
  expect(dailyAllowance([food], spent, '2026-12-10', 1)).toEqual(available(0))
})

test('belum ada batas belanja', () => {
  expect(dailyAllowance([], [], '2026-12-01', 1)).toEqual({ status: 'no-budget' })
  expect(dailyAllowance([rent, category({ id: 'hadiah' })], [], '2026-12-01', 1)).toEqual({
    status: 'no-budget',
  })
})

test('batas kategori pemasukan bukan anggaran belanja', () => {
  const salary = category({ id: 'gaji', type: 'income', monthlyLimit: 5_000_000 })
  expect(dailyAllowance([food, salary], [], '2026-12-01', 1)).toEqual(available(100_000))
})

test('batas baru di tengah bulan berlaku untuk seluruh bulan berjalan', () => {
  const spent = [transaction({ amount: 1_000_000, date: '2026-12-05' })]
  const raised = { ...food, monthlyLimit: 4_200_000 }
  // (4.200.000 - 1.000.000) / 16 hari
  expect(dailyAllowance([raised], spent, '2026-12-16', 1)).toEqual(available(200_000))
})

test('bulan dan tahun baru mulai dari awal lagi', () => {
  const spent = [transaction({ amount: 3_500_000, date: '2026-12-31' })]
  expect(dailyAllowance([food], spent, '2027-01-01', 1)).toEqual(available(100_000))
})

test('Februari memakai 28 atau 29 hari', () => {
  const budget = [category({ id: 'makan', monthlyLimit: 2_900_000 })]
  expect(dailyAllowance(budget, [], '2028-02-01', 1)).toEqual(available(100_000))
  expect(dailyAllowance(budget, [], '2026-02-01', 1)).toEqual(available(103_571))
})

describe('gajian tanggal 25', () => {
  const budget = [category({ id: 'makan', monthlyLimit: 3_000_000 })]

  test('anggaran dibagi dari 25 November sampai 24 Desember, 30 hari', () => {
    expect(dailyAllowance(budget, [], '2026-11-25', 25)).toEqual(available(100_000))
    expect(dailyAllowance(budget, [], '2026-12-24', 25)).toEqual(available(3_000_000))
  })

  test('belanja tetap dihitung setelah ganti bulan, dan mulai lagi saat gajian', () => {
    const spent = [transaction({ amount: 2_000_000, date: '2026-11-30' })]
    // Sisa 1.000.000 untuk 1 sampai 24 Desember.
    expect(dailyAllowance(budget, spent, '2026-12-01', 25)).toEqual(available(41_666))
    // Periode baru sampai 24 Januari, 31 hari.
    expect(dailyAllowance(budget, spent, '2026-12-25', 25)).toEqual(available(96_774))
  })

  test('belanja sehari sebelum gajian tidak ikut periode baru', () => {
    const spent = [transaction({ amount: 2_900_000, date: '2026-11-24' })]
    expect(dailyAllowance(budget, spent, '2026-11-25', 25)).toEqual(available(100_000))
  })
})
