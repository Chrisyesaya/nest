import { addDays } from '../finance/date'
import type { Account, Category, LocalDate, Transaction } from '../finance/types'

export type NestData = {
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  /** Tanggal gajian, 1 sampai 31. Jatah dihitung dari gajian ke gajian. */
  payday: number
}

const PAYDAY = 25

const accounts: Account[] = [
  { id: 'bca', name: 'BCA', openingBalance: 4_250_000 },
  { id: 'gopay', name: 'GoPay', openingBalance: 350_000 },
  { id: 'tunai', name: 'Tunai', openingBalance: 400_000 },
]

const expense = { type: 'expense', isFixed: false } as const
const bill = { type: 'expense', isFixed: true } as const

const categories: Category[] = [
  { ...expense, id: 'makan', name: 'Makan & minum', monthlyLimit: 1_900_000, keywords: ['makan', 'kopi', 'nasi', 'sarapan', 'bakso', 'ayam', 'mie', 'teh', 'jajan', 'martabak'] },
  { ...expense, id: 'transport', name: 'Transport', monthlyLimit: 450_000, keywords: ['bensin', 'parkir', 'ojek', 'tol', 'kereta', 'gojek', 'grab'] },
  { ...expense, id: 'belanja', name: 'Belanja', monthlyLimit: 600_000, keywords: ['belanja', 'sabun', 'indomaret', 'alfamart', 'baju'] },
  { ...expense, id: 'hiburan', name: 'Hiburan', monthlyLimit: 120_000, keywords: ['nonton', 'bioskop', 'game', 'buku'] },
  { ...expense, id: 'kesehatan', name: 'Kesehatan', monthlyLimit: null, keywords: ['obat', 'dokter', 'vitamin'] },
  { ...bill, id: 'kos', name: 'Kos', monthlyLimit: 1_500_000, keywords: ['kos'] },
  { ...bill, id: 'internet', name: 'Internet', monthlyLimit: 350_000, keywords: ['internet', 'wifi'] },
  { ...bill, id: 'listrik', name: 'Listrik', monthlyLimit: 200_000, keywords: ['listrik', 'token'] },
  { id: 'gaji', name: 'Gaji', type: 'income', isFixed: false, monthlyLimit: null, keywords: ['gaji'] },
  { id: 'lainnya', name: 'Pemasukan lain', type: 'income', isFixed: false, monthlyLimit: null, keywords: ['bonus', 'cashback', 'refund'] },
]

type Entry = Pick<Transaction, 'note' | 'amount' | 'accountId'> &
  Partial<Pick<Transaction, 'type' | 'categoryId' | 'toAccountId'>>

const lunches: Entry[] = [
  { note: 'Nasi padang', amount: 28_000, accountId: 'gopay', categoryId: 'makan' },
  { note: 'Ayam geprek', amount: 23_000, accountId: 'tunai', categoryId: 'makan' },
  { note: 'Bakso', amount: 20_000, accountId: 'tunai', categoryId: 'makan' },
  { note: 'Mie ayam', amount: 18_000, accountId: 'tunai', categoryId: 'makan' },
  { note: 'Makan siang kantor', amount: 35_000, accountId: 'gopay', categoryId: 'makan' },
]

/** Pola belanja yang tetap per tanggal, supaya data contoh selalu sama dan masuk akal. */
function entriesOn(date: LocalDate): Entry[] {
  const day = Number(date.slice(8))
  const entries: Entry[] = []
  const add = (isDue: boolean, entry: Entry) => isDue && entries.push(entry)

  add(day === PAYDAY, { note: 'Gaji', amount: 6_500_000, accountId: 'bca', type: 'income', categoryId: 'gaji' })
  add(day === 26, { note: 'Kos', amount: 1_500_000, accountId: 'bca', categoryId: 'kos' })
  add(day % 7 === 2, { note: '', amount: 350_000, accountId: 'bca', type: 'transfer', toAccountId: 'gopay' })
  add(day % 10 === 3, { note: 'Tarik tunai', amount: 300_000, accountId: 'bca', type: 'transfer', toAccountId: 'tunai' })
  add(day === 5, { note: 'Token listrik', amount: 200_000, accountId: 'bca', categoryId: 'listrik' })
  add(day === 27, { note: 'Internet', amount: 350_000, accountId: 'bca', categoryId: 'internet' })
  add(day === 16, { note: 'Cashback', amount: 25_000, accountId: 'gopay', type: 'income', categoryId: 'lainnya' })
  add(day % 6 === 4, { note: 'Bensin', amount: 40_000, accountId: 'tunai', categoryId: 'transport' })
  add(day % 9 === 8, { note: 'Ojek', amount: 18_000, accountId: 'gopay', categoryId: 'transport' })
  add(day % 8 === 3, { note: 'Belanja mingguan', amount: 68_000, accountId: 'bca', categoryId: 'belanja' })
  add(day === 7, { note: 'Nonton', amount: 65_000, accountId: 'gopay', categoryId: 'hiburan' })
  add(day === 23, { note: 'Buku', amount: 75_000, accountId: 'bca', categoryId: 'hiburan' })
  add(day === 15, { note: 'Vitamin', amount: 55_000, accountId: 'gopay', categoryId: 'kesehatan' })
  add(day === 24, { note: 'Kado ulang tahun', amount: 45_000, accountId: 'gopay', categoryId: null })
  add(day % 4 === 1, { note: 'Makan malam', amount: 42_000, accountId: 'gopay', categoryId: 'makan' })
  entries.push(lunches[day % lunches.length]!)
  add(day % 2 === 0, { note: 'Kopi', amount: 22_000, accountId: 'gopay', categoryId: 'makan' })
  return entries
}

/** Data fiktif dari dua bulan sebelumnya sampai hari ini. */
export function createDemoData(today: LocalDate): NestData {
  const firstOfMonth = `${today.slice(0, 8)}01`
  const previousMonth = `${addDays(firstOfMonth, -1).slice(0, 8)}01`
  const start = `${addDays(previousMonth, -1).slice(0, 8)}01`

  const transactions: Transaction[] = []
  for (let date = start; date <= today; date = addDays(date, 1)) {
    entriesOn(date).forEach((entry, index) =>
      transactions.push({
        type: 'expense',
        categoryId: null,
        toAccountId: null,
        ...entry,
        id: `demo-${date}-${index}`,
        date,
        // Sehari lebih awal, supaya di zona waktu mana pun catatan baru selalu paling atas.
        createdAt: `${addDays(date, -1)}T08:00:${String(index).padStart(2, '0')}Z`,
      }),
    )
  }
  return { accounts, categories, transactions, payday: PAYDAY }
}
