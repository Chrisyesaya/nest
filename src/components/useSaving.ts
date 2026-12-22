import { useState } from 'react'
import { reasonOf } from '../failure'

/** Menyimpan sambil mengunci tombolnya. Kalau gagal, isian tetap ada dan pesannya ditampilkan. */
export function useSaving() {
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** Benar kalau berhasil. */
  async function run(save: () => Promise<void>): Promise<boolean> {
    if (isSaving) return false
    setIsSaving(true)
    setError(null)
    try {
      await save()
      return true
    } catch (failure) {
      setError(`Belum tersimpan. ${reasonOf(failure)}`)
      return false
    } finally {
      setIsSaving(false)
    }
  }

  return { isSaving, error, run }
}
