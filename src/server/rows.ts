import type { Account, Category, Transaction } from '../finance/types'

// Bentuk baris di database, sesuai supabase/migrations.

export type AccountRow = { id: string; name: string; opening_balance: number }

export type CategoryRow = {
  id: string
  name: string
  type: Category['type']
  monthly_limit: number | null
  is_fixed: boolean
  keywords: string[]
}

export type TransactionRow = {
  id: string
  type: Transaction['type']
  amount: number
  date: string
  note: string
  account_id: string
  to_account_id: string | null
  category_id: string | null
  created_at: string
}

export const toAccount = (row: AccountRow): Account => ({
  id: row.id,
  name: row.name,
  openingBalance: row.opening_balance,
})

export const fromAccount = (account: Account): AccountRow => ({
  id: account.id,
  name: account.name,
  opening_balance: account.openingBalance,
})

export const toCategory = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  type: row.type,
  monthlyLimit: row.monthly_limit,
  isFixed: row.is_fixed,
  keywords: row.keywords,
})

export const fromCategory = (category: Category): CategoryRow => ({
  id: category.id,
  name: category.name,
  type: category.type,
  monthly_limit: category.monthlyLimit,
  is_fixed: category.isFixed,
  keywords: category.keywords,
})

export const toTransaction = (row: TransactionRow): Transaction => ({
  id: row.id,
  type: row.type,
  amount: row.amount,
  date: row.date,
  note: row.note,
  accountId: row.account_id,
  toAccountId: row.to_account_id,
  categoryId: row.category_id,
  // Disamakan dengan format perangkat, karena urutan transaksi dibandingkan sebagai teks.
  createdAt: new Date(row.created_at).toISOString(),
})

export const fromTransaction = (transaction: Transaction): TransactionRow => ({
  id: transaction.id,
  type: transaction.type,
  amount: transaction.amount,
  date: transaction.date,
  note: transaction.note,
  account_id: transaction.accountId,
  to_account_id: transaction.toAccountId,
  category_id: transaction.categoryId,
  created_at: transaction.createdAt,
})
