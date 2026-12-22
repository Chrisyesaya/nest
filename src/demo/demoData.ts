import { addDays } from '../finance/date'
import { defaultCategories } from '../finance/defaultCategories'
import type { Account, LocalDate, NestData, Transaction } from '../finance/types'

const PAYDAY = 25

const accounts: Account[] = [
  { id: 'bca', name: 'BCA', openingBalance: 4_250_000 },
  { id: 'gopay', name: 'GoPay', openingBalance: 350_000 },
  { id: 'tunai', name: 'Tunai', openingBalance: 400_000 },
]

const limits: Record<string, number> = {
  makan: 1_900_000,
  transport: 450_000,
  belanja: 600_000,
  hiburan: 120_000,
  kos: 1_500_000,
  internet: 350_000,
  listrik: 200_000,
}

const categories = defaultCategories.map((category) => ({ ...category, monthlyLimit: limits[category.id] ?? null }))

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
