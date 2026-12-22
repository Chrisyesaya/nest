import { expect, test } from 'vitest'
import { toCsv } from './csv'
import { accounts, category, transaction } from './fixtures'

const categories = [category({ id: 'makan', name: 'Makan & minum' })]

test('tanggal, nominal, dan nama ditulis lengkap, dari yang terlama', () => {
  const csv = toCsv(
    [
      transaction({ date: '2026-12-22', amount: 25_000, note: 'Kopi', accountId: 'gopay', categoryId: 'makan' }),
      transaction({ date: '2026-12-01', type: 'income', amount: 9_007_199_254_740_991, note: 'Gaji' }),
      transaction({ date: '2026-12-02', type: 'transfer', amount: 100_000, toAccountId: 'gopay' }),
    ],
    accounts,
    categories,
  )
  expect(csv).toBe(
    [
      'Tanggal,Jenis,Nominal,Kategori,Akun,Ke akun,Catatan',
      '2026-12-01,Pemasukan,9007199254740991,,BCA,,Gaji',
      '2026-12-02,Transfer,100000,,BCA,GoPay,',
      '2026-12-22,Pengeluaran,25000,Makan & minum,GoPay,,Kopi',
      '',
    ].join('\r\n'),
  )
})

test('koma, kutip, dan baris baru di catatan tidak menggeser kolom', () => {
  const csv = toCsv([transaction({ note: 'Nasi "padang", es teh\nmanis' })], accounts, categories)
  expect(csv).toContain(',"Nasi ""padang"", es teh\nmanis"\r\n')
})

test('catatan yang mirip rumus tidak dijalankan oleh spreadsheet', () => {
  const csv = toCsv([transaction({ note: '=1+1', amount: 5_000 }), transaction({ note: '@budi, patungan' })], accounts, categories)
  expect(csv).toContain(",5000,,BCA,,'=1+1\r\n")
  expect(csv).toContain(`,"'@budi, patungan"\r\n`)
})
