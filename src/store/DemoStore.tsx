import { type ReactNode, useRef, useState } from 'react'
import { createDemoData } from '../demo/demoData'
import { changes } from '../finance/changes'
import type { NestData } from '../finance/types'
import { type Actions, StoreContext, useToday } from '.'

/** Mode demo: data hanya ada di memori halaman ini dan tidak dikirim ke mana pun. */
export function DemoStore({ children }: { children: ReactNode }) {
  const today = useToday()
  const [data, setData] = useState(() => createDemoData(today))

  // Selalu dihitung dari data terbaru, dan perubahan yang tidak sah gagal di sini, bukan saat menggambar.
  const latest = useRef(data)
  async function commit(apply: (data: NestData) => NestData) {
    latest.current = apply(latest.current)
    setData(latest.current)
  }

  const actions: Actions = {
    saveTransaction: (transaction) => commit((current) => changes.saveTransaction(current, transaction)),
    deleteTransaction: (id) => commit((current) => changes.deleteTransaction(current, id)),
    saveCategory: (category) => commit((current) => changes.saveCategory(current, category)),
    deleteCategory: (id) => commit((current) => changes.deleteCategory(current, id)),
    saveAccount: (account) => commit((current) => changes.saveAccount(current, account)),
    deleteAccount: (id) => commit((current) => changes.deleteAccount(current, id)),
    savePayday: (payday) => commit((current) => changes.savePayday(current, payday)),
  }

  return (
    <StoreContext
      value={{
        ...data,
        ...actions,
        today,
        isDemo: true,
        user: null,
        backup: null,
        refreshProblem: null,
        loadLatest: async () => latest.current,
        deleteEverything: () => commit(() => createDemoData(today)),
      }}
    >
      {children}
    </StoreContext>
  )
}
