import { useEffect, useSyncExternalStore } from 'react'
import { newVersion } from '../newVersion'
import { useToast } from './Toast'

/** Menawarkan versi baru. Pengguna yang memilih kapan memuat ulang, supaya isian yang terbuka tidak hilang. */
export function NewVersionNotice() {
  const isWaiting = useSyncExternalStore(newVersion.subscribe, newVersion.isWaiting, () => false)
  const showToast = useToast()

  useEffect(() => {
    if (!isWaiting) return
    showToast({
      message: 'Nest versi baru sudah siap.',
      action: { label: 'Muat ulang', run: newVersion.activate },
      isProblem: true,
    })
  }, [isWaiting, showToast])
  return null
}
