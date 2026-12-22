import type { Account, Category, Transaction } from './types'

/** Data contoh untuk tes. */
export const accounts: Account[] = [
  { id: 'bca', name: 'BCA', openingBalance: 5_000_000 },
  { id: 'gopay', name: 'GoPay', openingBalance: 200_000 },
  { id: 'tunai', name: 'Tunai', openingBalance: 0 },
]

export function category(fields: Partial<Category> & { id: string }): Category {
  return { name: fields.id, type: 'expense', monthlyLimit: null, isFixed: false, keywords: [], ...fields }
}

let count = 0

export function transaction(fields: Partial<Transaction>): Transaction {
  count += 1
  return {
    id: `t${count}`,
    type: 'expense',
    amount: 10_000,
    date: '2026-12-01',
    note: '',
    accountId: 'bca',
    toAccountId: null,
    categoryId: null,
    createdAt: new Date(Date.UTC(2026, 0, 1) + count * 1000).toISOString(),
    ...fields,
  }
}
