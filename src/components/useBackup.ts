import { reasonOf } from '../failure'
import type { Backup } from '../store'
import { useToast } from './Toast'

/** Mengunduh cadangan, lalu mengabarkan hasilnya. */
export function useBackup() {
  const showToast = useToast()
  return async function save(backup: Backup) {
    try {
      await backup.save()
      showToast({ message: 'Cadangan diunduh. Simpan juga di luar perangkat ini, misalnya di Google Drive.' })
    } catch (failure) {
      showToast({
        message: `Belum dicadangkan. ${reasonOf(failure)}`,
        action: { label: 'Coba lagi', run: () => save(backup) },
        isProblem: true,
      })
    }
  }
}
