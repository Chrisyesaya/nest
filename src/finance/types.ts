/** Tanggal kalender di perangkat pengguna, ditulis YYYY-MM-DD. */
export type LocalDate = string

/** Rentang tanggal, start dan end sama-sama termasuk. */
export type Period = { start: LocalDate; end: LocalDate }

export type Account = {
  id: string
  name: string
  openingBalance: number
}

export type Category = {
  id: string
  name: string
  type: 'expense' | 'income'
  monthlyLimit: number | null
  /** Tagihan tetap, misalnya kos dan internet. */
  isFixed: boolean
  keywords: string[]
}

export type Transaction = {
  id: string
  type: 'expense' | 'income' | 'transfer'
  /** Rupiah penuh, selalu lebih dari nol. Arahnya ditentukan oleh type. */
  amount: number
  date: LocalDate
  note: string
  accountId: string
  /** Hanya untuk transfer. */
  toAccountId: string | null
  categoryId: string | null
  createdAt: string
}

/** Semua data satu pengguna. */
export type NestData = {
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  /** Tanggal gajian, 1 sampai 31. Jatah dihitung dari gajian ke gajian. */
  payday: number
}
