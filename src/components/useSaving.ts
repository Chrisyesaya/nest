import { useEffect, useRef, useState } from 'react'
import { reasonOf } from '../failure'
import { type ToastContent, useToast } from './Toast'

/**
 * Menyimpan isi formulir sambil mengunci tombolnya. Kalau gagal, isiannya tetap ada dan alasannya
 * ditampilkan. Formulir yang ditutup sebelum selesai tetap dikabari hasilnya lewat toast.
 */
export function useSaving(onDone: () => void) {
  const showToast = useToast()
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isOpen = useRef(true)
  useEffect(() => {
    isOpen.current = true
    return () => {
      isOpen.current = false
    }
  }, [])

  async function run(save: () => Promise<void>, success?: ToastContent) {
    if (isSaving) return
    setIsSaving(true)
    setError(null)
    try {
      await save()
      if (success) showToast(success)
      // Formulir lain mungkin sudah dibuka. Jangan sampai ikut tertutup.
      if (isOpen.current) onDone()
    } catch (failure) {
      const message = `Belum tersimpan. ${reasonOf(failure)}`
      if (isOpen.current) setError(message)
      else showToast({ message, action: { label: 'Coba lagi', run: () => run(save, success) }, isProblem: true })
    } finally {
      setIsSaving(false)
    }
  }

  return { isSaving, error, run }
}
