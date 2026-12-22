import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { createDemoData, type NestData } from './demo/demoData'
import { toLocalDate } from './finance/date'
import * as list from './finance/transactions'
import type { Category, LocalDate, Transaction } from './finance/types'

type Store = NestData & {
  today: LocalDate
  addTransaction: (transaction: Transaction) => void
  updateTransaction: (transaction: Transaction) => void
  deleteTransaction: (id: string) => void
  updateCategory: (category: Category) => void
}

const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore harus dipakai di dalam DemoStore')
  return store
}

/** Mode demo: data hanya ada di memori halaman ini dan tidak dikirim ke mana pun. */
export function DemoStore({ children }: { children: ReactNode }) {
  const today = useToday()
  const [data, setData] = useState(() => createDemoData(today))

  const changeTransactions = (change: (transactions: Transaction[]) => Transaction[]) =>
    setData((current) => ({ ...current, transactions: change(current.transactions) }))

  const store: Store = {
    ...data,
    today,
    addTransaction: (added) => changeTransactions((all) => list.addTransaction(all, added)),
    updateTransaction: (updated) =>
      changeTransactions((all) => all.map((item) => (item.id === updated.id ? updated : item))),
    deleteTransaction: (id) => changeTransactions((all) => all.filter((item) => item.id !== id)),
    updateCategory: (updated) =>
      setData((current) => ({
        ...current,
        categories: current.categories.map((item) => (item.id === updated.id ? updated : item)),
      })),
  }

  return <StoreContext value={store}>{children}</StoreContext>
}

/** Ikut berganti kalau aplikasi dibiarkan terbuka sampai lewat tengah malam. */
function useToday(): LocalDate {
  const [today, setToday] = useState(() => toLocalDate(new Date()))
  useEffect(() => {
    const refresh = () => setToday(toLocalDate(new Date()))
    const timer = setInterval(refresh, 30_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}
