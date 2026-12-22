import { describe, expect, test } from 'vitest'
import { accounts, category, transaction } from './fixtures'
import { parseQuickEntry } from './quickEntry'
import type { Transaction } from './types'

const categories = [
  category({ id: 'makan', name: 'Makan & minum', keywords: ['kopi', 'makan', 'nasi'] }),
  category({ id: 'transport', keywords: ['bensin', 'parkir'] }),
  category({ id: 'gaji', type: 'income', keywords: ['gaji'] }),
]

function read(text: string, history: Transaction[] = []) {
  return parseQuickEntry(text, { accounts, categories, history, today: '2026-12-22' })
}

describe('contoh di PRD', () => {
  test('kopi 25rb gopay', () => {
    expect(read('kopi 25rb gopay')).toEqual({
      type: 'expense',
      amount: 25_000,
      note: 'Kopi',
      categoryId: 'makan',
      accountId: 'gopay',
      toAccountId: null,
      date: '2026-12-22',
    })
  })

  test('gaji 5,2jt bca', () => {
    expect(read('gaji 5,2jt bca')).toMatchObject({
      type: 'income',
      amount: 5_200_000,
      categoryId: 'gaji',
      accountId: 'bca',
    })
  })

  test('bensin 30rb kemarin', () => {
    expect(read('bensin 30rb kemarin')).toMatchObject({
      type: 'expense',
      amount: 30_000,
      note: 'Bensin',
      categoryId: 'transport',
      date: '2026-12-21',
    })
  })

  test('2 kopi 50rb', () => {
    expect(read('2 kopi 50rb')).toMatchObject({ amount: 50_000, note: '2 kopi', categoryId: 'makan' })
  })

  test('transfer 500rb bca ke gopay', () => {
    expect(read('transfer 500rb bca ke gopay')).toEqual({
      type: 'transfer',
      amount: 500_000,
      note: '',
      categoryId: null,
      accountId: 'bca',
      toAccountId: 'gopay',
      date: '2026-12-22',
    })
  })

  test('kopi', () => {
    expect(read('kopi')).toMatchObject({ amount: null, note: 'Kopi', categoryId: 'makan' })
  })
})

describe('nominal', () => {
  test.each([
    ['kopi 25000', 25_000],
    ['kopi 25.000', 25_000],
    ['kopi Rp25.000 gopay', 25_000],
    ['25rb kopi', 25_000],
    ['kopi 25 ribu', 25_000],
    ['kopi 25rb, gopay', 25_000],
    ['3 kopi 75000', 75_000],
    ['parkir 500', 500],
  ])('%s', (text, amount) => {
    expect(read(text).amount).toBe(amount)
  })

  test.each([
    ['2 kopi', 'jumlah barang'],
    ['kopi 25', 'terlalu kecil tanpa satuan'],
    ['kopi 25,000', 'pecahan tanpa satuan'],
    ['kopi 20rb donat 15rb', 'dua nominal'],
    ['laptop 1jt 500rb', 'dua nominal'],
    ['beras 5kg', 'satuan berat'],
    ['pulsa 08123456789', 'nomor telepon'],
    ['rumah 1.250jt', 'artinya bisa dua'],
  ])('%s: minta nominal, %s', (text) => {
    expect(read(text).amount).toBeNull()
  })
})

describe('akun', () => {
  test('yang tidak disebut memakai akun dari transaksi yang terakhir dicatat', () => {
    const history = [
      transaction({ accountId: 'gopay', date: '2026-12-01', createdAt: '2026-12-20T10:00:00Z' }),
      transaction({ accountId: 'bca', date: '2026-12-19', createdAt: '2026-12-19T10:00:00Z' }),
    ]
    expect(read('kopi 25rb', history).accountId).toBe('gopay')
  })

  test('tanpa riwayat memakai akun pertama', () => {
    expect(read('kopi 25rb').accountId).toBe('bca')
  })

  test('nama yang lebih panjang menang', () => {
    const digital = [...accounts, { id: 'digital', name: 'BCA Digital', openingBalance: 0 }]
    const context = { accounts: digital, categories, history: [], today: '2026-12-22' }
    expect(parseQuickEntry('kopi 25rb bca digital', context)).toMatchObject({
      accountId: 'digital',
      note: 'Kopi',
    })
  })

  test('nama akun di dalam kata lain tidak dianggap akun', () => {
    expect(read('tunainya 25rb')).toMatchObject({ accountId: 'bca', note: 'Tunainya' })
  })

  test('kata depan ikut dibuang dari catatan', () => {
    expect(read('kopi 25rb pakai gopay')).toMatchObject({ accountId: 'gopay', note: 'Kopi' })
  })

  test('belum punya akun', () => {
    const context = { accounts: [], categories, history: [], today: '2026-12-22' }
    expect(parseQuickEntry('kopi 25rb', context).accountId).toBeNull()
  })
})

describe('transfer', () => {
  test('arah mengikuti kata "ke", bukan urutan', () => {
    expect(read('transfer ke gopay dari bca 500rb')).toMatchObject({
      type: 'transfer',
      accountId: 'bca',
      toAccountId: 'gopay',
    })
  })

  test('ke orang lain adalah pengeluaran', () => {
    expect(read('transfer 500rb ke budi bca')).toMatchObject({
      type: 'expense',
      accountId: 'bca',
      note: 'Transfer ke budi',
    })
  })

  test('asal yang sama dengan tujuan tidak diterima', () => {
    expect(read('transfer 500rb gopay ke gopay').accountId).toBeNull()
    expect(read('transfer 500rb ke bca').accountId).toBeNull()
  })
})

describe('kategori', () => {
  test('nama kategori dikenali tanpa kata kunci', () => {
    const own = [...categories, category({ id: 'c1', name: 'Kucing' })]
    const draft = parseQuickEntry('pasir kucing 45rb', { accounts, categories: own, history: [], today: '2026-12-22' })
    expect(draft.categoryId).toBe('c1')
  })
  test('catatan yang sama sebelumnya mengalahkan kata kunci', () => {
    const history = [transaction({ note: 'Kopi', categoryId: 'transport' })]
    expect(read('kopi 25rb', history).categoryId).toBe('transport')
  })

  test('riwayat terbaru yang dipakai', () => {
    const history = [
      transaction({ note: 'pulsa', categoryId: 'makan' }),
      transaction({ note: 'Pulsa', categoryId: 'transport' }),
    ]
    expect(read('pulsa 50rb', history).categoryId).toBe('transport')
  })

  test('kategori yang sudah dihapus tidak dipakai lagi', () => {
    const history = [transaction({ note: 'Kopi', categoryId: 'terhapus' })]
    expect(read('kopi 25rb', history).categoryId).toBe('makan')
  })

  test('yang tidak dikenal menjadi pengeluaran tanpa kategori', () => {
    expect(read('hadiah 100rb')).toMatchObject({ type: 'expense', categoryId: null })
  })
})

test('kemarin di awal bulan dan tahun', () => {
  const context = { accounts, categories, history: [], today: '2027-01-01' }
  expect(parseQuickEntry('kopi 25rb kemarin', context).date).toBe('2026-12-31')
})

describe('top up', () => {
  test('mengisi akun yang disebut, asalnya tidak ditebak', () => {
    expect(read('top up gopay 50rb')).toMatchObject({
      type: 'transfer',
      amount: 50_000,
      accountId: null,
      toAccountId: 'gopay',
      note: '',
    })
  })

  test.each(['top up gopay 50rb dari bca', 'topup saldo gopay 50rb bca', 'top up 50rb bca ke gopay'])(
    '%s',
    (text) => {
      expect(read(text)).toMatchObject({ type: 'transfer', accountId: 'bca', toAccountId: 'gopay' })
    },
  )

  test('barang lain yang dibayar memakai akun adalah pengeluaran', () => {
    expect(read('top up game 50rb gopay')).toMatchObject({
      type: 'expense',
      accountId: 'gopay',
      note: 'Top up game',
    })
  })
})

test('transfer dengan asal yang disebut belakangan', () => {
  expect(read('transfer gopay dari bca 500rb')).toMatchObject({
    accountId: 'bca',
    toAccountId: 'gopay',
  })
})

describe('tanggal yang tidak dikenali diminta, bukan ditebak', () => {
  test.each(['besok', 'lusa', 'kemarin lusa', '20/12', 'tgl 5', 'minggu lalu', 'hari ini kemarin'])(
    'kopi 25rb %s',
    (when) => {
      expect(read(`kopi 25rb ${when}`)).toMatchObject({ date: null, amount: 25_000, note: 'Kopi' })
    },
  )
})
