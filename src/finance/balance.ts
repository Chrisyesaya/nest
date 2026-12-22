import type { Account, LocalDate, Transaction } from './types'

/** Saldo awal ditambah semua transaksi sampai hari ini. */
export function accountBalance(
  account: Account,
  transactions: Transaction[],
  today: LocalDate,
): number {
  return transactions
    .filter((transaction) => transaction.date <= today)
    .reduce((balance, transaction) => balance + effectOn(account.id, transaction), account.openingBalance)
}

export function totalBalance(
  accounts: Account[],
  transactions: Transaction[],
  today: LocalDate,
): number {
  return accounts.reduce(
    (total, account) => total + accountBalance(account, transactions, today),
    0,
  )
}

function effectOn(accountId: string, transaction: Transaction): number {
  const { type, amount } = transaction
  const isAccount = transaction.accountId === accountId
  switch (type) {
    case 'income':
      return isAccount ? amount : 0
    case 'expense':
      return isAccount ? -amount : 0
    case 'transfer':
      return (transaction.toAccountId === accountId ? amount : 0) - (isAccount ? amount : 0)
  }
}
