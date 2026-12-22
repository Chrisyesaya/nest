import { AnimatePresence } from 'motion/react'
import { useState } from 'react'
import { formatRupiah } from '../finance/rupiah'
import type { Transaction } from '../finance/types'
import { formatDay, transactionDetail, transactionTitle } from '../format'
import { useStore } from '../store'
import { CollapsingRow } from './CollapsingRow'
import { rowClass } from './Group'
import { Sheet } from './Sheet'
import { TransactionForm } from './TransactionForm'

export function TransactionRows({
  transactions,
  onSelect,
  showDay = false,
}: {
  transactions: Transaction[]
  onSelect: (transaction: Transaction) => void
  showDay?: boolean
}) {
  const { accounts, categories, today } = useStore()
  return (
    <AnimatePresence initial={false}>
      {transactions.map((transaction) => (
        <CollapsingRow key={transaction.id}>
          <button type="button" onClick={() => onSelect(transaction)} className={rowClass}>
            <span className="min-w-0 grow basis-40">
              <span className="line-clamp-2 font-medium break-words">{transactionTitle(transaction)}</span>
              <span className="line-clamp-2 text-caption text-ink-secondary">
                {transactionDetail(transaction, accounts, categories)}
                {showDay && ` · ${formatDay(transaction.date, today)}`}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">
              {transaction.type === 'income' && '+'}
              {formatRupiah(transaction.amount)}
            </span>
          </button>
        </CollapsingRow>
      ))}
    </AnimatePresence>
  )
}

/** Sheet untuk mengubah atau menghapus transaksi yang dipilih dari daftar. */
export function useTransactionEditor() {
  const [editing, setEditing] = useState<Transaction | null>(null)
  const close = () => setEditing(null)
  const sheet = (
    <Sheet title="Ubah transaksi" open={editing !== null} onClose={close}>
      {editing && <TransactionForm transaction={editing} onDone={close} />}
    </Sheet>
  )
  return { edit: setEditing, sheet }
}
