import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { Loading } from '../components/Loading'
import { LoadFailed } from '../components/LoadFailed'
import { askToKeep, isWipedWhenUnused, onSavedElsewhere, readSaved, type Saved, updateSaved } from '../device/storage'
import { download } from '../download'
import { Failure, reasonOf } from '../failure'
import { checkData, toBackup } from '../finance/backup'
import { changes } from '../finance/changes'
import { addDays, toLocalDate } from '../finance/date'
import type { NestData } from '../finance/types'
import { BrokenDataPage } from '../pages/BrokenDataPage'
import { WelcomePage } from '../pages/WelcomePage'
import { type Actions, type Restore, StoreContext, useToday } from '.'

/** Harus sebelum browsernya sempat menghapus, kalau browsernya begitu. */
const daysBeforeReminder = () => (isWipedWhenUnused() ? 3 : 14)

/** Data yang hanya ada di perangkat ini. Layar baru berubah setelah datanya benar-benar tertulis. */
export function DeviceStore({ children }: { children: ReactNode }) {
  const today = useToday()
  /** undefined berarti belum dibaca, null berarti belum mulai dipakai. */
  const [saved, setSaved] = useState<Saved | null>()
  const [broken, setBroken] = useState<Saved | null>(null)
  const [error, setError] = useState<unknown>(null)

  const load = useCallback(async () => {
    try {
      const latest = await readSaved()
      // Angka dari data yang rusak lebih buruk daripada tidak ada angka.
      const isBroken = latest !== null && checkData(latest.data) === null
      setBroken(isBroken ? latest : null)
      if (!isBroken) setSaved(latest)
      setError(null)
    } catch (failure) {
      setError(failure)
    }
  }, [])

  useEffect(() => {
    void load()
    return onSavedElsewhere(load)
  }, [load])

  if (saved === undefined && !broken) {
    return error ? <LoadFailed reason={reasonOf(error)} onRetry={load} /> : <Loading />
  }

  const restore: Restore = async (data, savedAt) => {
    let previous: Saved | null = null
    setSaved(
      await updateSaved((current) => {
        previous = current
        return { data, backedUpAt: savedAt, unsavedSince: null }
      }),
    )
    setBroken(null)
    askToKeep()
    return async () => setSaved(await updateSaved(() => previous))
  }

  if (broken) {
    return (
      <BrokenDataPage
        onDownload={() => download(`nest-rusak-${today}.json`, 'application/json', JSON.stringify(broken))}
        onRestore={restore}
      />
    )
  }
  if (!saved) {
    return (
      <WelcomePage
        today={today}
        onStart={async (first) => {
          // Kalau tab lain sudah lebih dulu mulai, yang berlaku yang di sana.
          setSaved(
            await updateSaved(
              (current) => current ?? { data: first, backedUpAt: null, unsavedSince: new Date().toISOString() },
            ),
          )
          askToKeep()
        }}
        onRestore={restore}
      />
    )
  }

  /** Selalu dihitung dari yang tersimpan, bukan dari layar, karena tab lain bisa menyimpan juga. */
  async function commit(change: (data: NestData) => NestData) {
    try {
      setSaved(
        await updateSaved((current) => {
          if (!current) throw new Failure('Datanya sudah dihapus di tab lain.')
          const data = checkData(change(current.data))
          if (!data) throw new Failure('Akun atau kategorinya sudah berubah di tab lain. Pilih lagi, lalu simpan.')
          return { ...current, data, unsavedSince: current.unsavedSince ?? new Date().toISOString() }
        }),
      )
    } catch (failure) {
      void load()
      throw failure
    }
  }

  const actions: Actions = {
    saveTransaction: (transaction) => commit((data) => changes.saveTransaction(data, transaction)),
    deleteTransaction: (id) => commit((data) => changes.deleteTransaction(data, id)),
    saveCategory: (category) => commit((data) => changes.saveCategory(data, category)),
    deleteCategory: (id) => commit((data) => changes.deleteCategory(data, id)),
    saveAccount: (account) => commit((data) => changes.saveAccount(data, account)),
    deleteAccount: (id) => commit((data) => changes.deleteAccount(data, id)),
    savePayday: (payday) => commit((data) => changes.savePayday(data, payday)),
  }

  const { data, backedUpAt, unsavedSince } = saved
  return (
    <StoreContext
      value={{
        ...data,
        ...actions,
        today,
        isDemo: false,
        user: null,
        refreshProblem: null,
        backup: {
          lastAt: backedUpAt,
          isDue:
            unsavedSince !== null && addDays(toLocalDate(new Date(unsavedSince)), daysBeforeReminder()) <= today,
          save: async () => {
            const now = new Date().toISOString()
            const next = await updateSaved(
              (current) => current && { ...current, backedUpAt: now, unsavedSince: null },
            )
            setSaved(next)
            if (!next) throw new Failure('Datanya sudah dihapus di tab lain.')
            download(`nest-cadangan-${today}.json`, 'application/json', toBackup(next.data, now))
          },
          restore,
        },
        loadLatest: async () => {
          const latest = await readSaved()
          setSaved(latest)
          if (!latest) throw new Failure('Datanya sudah dihapus di tab lain.')
          return latest.data
        },
        deleteEverything: async () => setSaved(await updateSaved(() => null)),
      }}
    >
      {children}
    </StoreContext>
  )
}
