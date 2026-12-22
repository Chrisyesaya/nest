import type { Account, Category, NestData, Transaction } from './types'

/** Menambah, atau mengganti yang id-nya sama. Klik dua kali atau kirim ulang tetap menghasilkan satu. */
export function saveById<Item extends { id: string }>(items: Item[], saved: Item): Item[] {
  return items.some(({ id }) => id === saved.id)
    ? items.map((item) => (item.id === saved.id ? saved : item))
    : [...items, saved]
}

const withoutId = <Item extends { id: string }>(items: Item[], removed: string) =>
  items.filter(({ id }) => id !== removed)

/** Semua perubahan data yang bisa dilakukan. Dipakai mode demo, dan untuk layar setelah tersimpan di server. */
export const changes = {
  saveTransaction: (data: NestData, transaction: Transaction): NestData => ({
    ...data,
    transactions: saveById(data.transactions, transaction),
  }),
  deleteTransaction: (data: NestData, id: string): NestData => ({
    ...data,
    transactions: withoutId(data.transactions, id),
  }),
  saveCategory: (data: NestData, category: Category): NestData => ({
    ...data,
    categories: saveById(data.categories, category),
  }),
  /** Transaksinya tetap ada, tanpa kategori. */
  deleteCategory: (data: NestData, id: string): NestData => ({
    ...data,
    categories: withoutId(data.categories, id),
    transactions: data.transactions.map((transaction) =>
      transaction.categoryId === id ? { ...transaction, categoryId: null } : transaction,
    ),
  }),
  saveAccount: (data: NestData, account: Account): NestData => ({
    ...data,
    accounts: saveById(data.accounts, account),
  }),
  deleteAccount: (data: NestData, id: string): NestData => {
    if (isAccountUsed(data.transactions, id)) throw new Error('Akun masih punya transaksi')
    return { ...data, accounts: withoutId(data.accounts, id) }
  },
  savePayday: (data: NestData, payday: number): NestData => ({ ...data, payday }),
}

/** Akun yang masih punya transaksi tidak boleh dihapus, supaya saldo akun lain tidak berubah. */
export function isAccountUsed(transactions: Transaction[], id: string): boolean {
  return transactions.some(({ accountId, toAccountId }) => accountId === id || toAccountId === id)
}
