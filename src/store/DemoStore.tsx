import { type ReactNode, useState } from 'react'
import { createDemoData } from '../demo/demoData'
import { changes } from '../finance/changes'
import { type Actions, StoreContext, useToday } from '.'

/** Mode demo: data hanya ada di memori halaman ini dan tidak dikirim ke mana pun. */
export function DemoStore({ children }: { children: ReactNode }) {
  const today = useToday()
  const [data, setData] = useState(() => createDemoData(today))

  const actions: Actions = {
    saveTransaction: async (transaction) => setData((current) => changes.saveTransaction(current, transaction)),
    deleteTransaction: async (id) => setData((current) => changes.deleteTransaction(current, id)),
    saveCategory: async (category) => setData((current) => changes.saveCategory(current, category)),
    deleteCategory: async (id) => setData((current) => changes.deleteCategory(current, id)),
    saveAccount: async (account) => setData((current) => changes.saveAccount(current, account)),
    // Dihitung di luar setData, supaya akun yang masih dipakai gagal di sini dan bukan saat menggambar.
    deleteAccount: async (id) => setData(changes.deleteAccount(data, id)),
    savePayday: async (payday) => setData((current) => changes.savePayday(current, payday)),
  }

  return (
    <StoreContext
      value={{
        ...data,
        ...actions,
        today,
        user: null,
        refreshProblem: null,
        deleteEverything: async () => setData(createDemoData(today)),
      }}
    >
      {children}
    </StoreContext>
  )
}
