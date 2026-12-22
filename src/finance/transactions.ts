import type { Transaction } from './types'

/**
 * Menambah transaksi. id dibuat saat formulir dibuka, jadi klik dua kali atau retry
 * membawa id yang sama dan diabaikan.
 */
export function addTransaction(
  transactions: Transaction[],
  added: Transaction,
): Transaction[] {
  return transactions.some((transaction) => transaction.id === added.id)
    ? transactions
    : [...transactions, added]
}
