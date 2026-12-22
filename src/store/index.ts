import { createContext, useContext, useEffect, useState } from 'react'
import type { changes } from '../finance/changes'
import { toLocalDate } from '../finance/date'
import type { LocalDate, NestData } from '../finance/types'

type Changes = typeof changes

/** Tiap perubahan baru selesai setelah benar-benar tersimpan, dan gagal kalau tidak. */
export type Actions = {
  [Name in keyof Changes]: (argument: Parameters<Changes[Name]>[1]) => Promise<void>
}

export type Store = NestData &
  Actions & {
    today: LocalDate
    /** null di mode demo. */
    user: User | null
    /** Diisi kalau data di layar gagal diperbarui, jadi mungkin sudah lama. */
    refreshProblem: { reason: string; retry: () => void } | null
    /** Data terbaru, untuk hitungan yang tidak boleh memakai layar yang mungkin sudah lama. */
    loadLatest: () => Promise<NestData>
    /** Menghapus semua data, lalu kembali seperti baru pertama kali dibuka. */
    deleteEverything: () => Promise<void>
  }

type User = { email: string; photoUrl?: string; signOut: () => Promise<void> }

export const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore harus dipakai di dalam DemoStore atau AccountStore')
  return store
}

/** Ikut berganti kalau aplikasi dibiarkan terbuka sampai lewat tengah malam. */
export function useToday(): LocalDate {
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
