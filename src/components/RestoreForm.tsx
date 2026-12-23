import { useState } from 'react'
import { type BackupResult, readBackup } from '../finance/backup'
import { toLocalDate } from '../finance/date'
import { formatFullDate } from '../format'
import type { Restore } from '../store'
import { Button } from './Button'
import { SaveError } from './SaveError'
import { undo, useToast } from './Toast'
import { useSaving } from './useSaving'

/** Memilih berkas cadangan, melihat isinya, baru memulihkannya. */
export function RestoreForm({
  willReplace,
  onRestore,
  onDone,
}: {
  /** Sudah ada data di sini yang akan diganti. */
  willReplace: boolean
  onRestore: Restore
  onDone: () => void
}) {
  const showToast = useToast()
  const { isSaving, error, run } = useSaving(onDone)
  const [picked, setPicked] = useState<BackupResult | null>(null)

  async function pick(file: File | undefined) {
    if (!file) return
    // Berkas bisa hilang atau tidak boleh dibaca, misalnya yang masih di cloud saat offline.
    const text = await file.text().catch(() => null)
    setPicked(text === null ? { ok: false, reason: 'Berkasnya tidak bisa dibuka.' } : readBackup(text))
  }

  const restore = (backup: Extract<BackupResult, { ok: true }>) =>
    run(async () => {
      const revert = await onRestore(backup.data, backup.savedAt)
      showToast({ message: 'Cadangan dipulihkan', action: willReplace ? undo(revert) : undefined })
    })

  return (
    <div className="flex flex-col gap-4">
      {picked?.ok ? (
        <p className="px-4 text-pretty">
          {`Cadangan dari ${formatFullDate(toLocalDate(new Date(picked.savedAt)))} berisi ${picked.data.accounts.length} akun dan ${picked.data.transactions.length} transaksi.${willReplace ? ' Semua data di perangkat ini akan diganti dengan isinya.' : ''}`}
        </p>
      ) : (
        <p className="px-4 text-pretty">Pilih berkas cadangan yang dulu diunduh dari Pengaturan Nest.</p>
      )}
      <SaveError message={error ?? (picked && !picked.ok ? picked.reason : null)} />
      {picked?.ok && (
        <Button isBusy={isSaving} onClick={() => restore(picked)}>
          {isSaving ? 'Memulihkan…' : 'Pulihkan'}
        </Button>
      )}
      <label className="flex min-h-13 cursor-pointer items-center justify-center rounded-group bg-surface px-4 font-semibold text-accent hover:bg-surface/60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
        {picked ? 'Pilih berkas lain' : 'Pilih berkas'}
        <input
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={(event) => {
            void pick(event.target.files?.[0])
            // Supaya memilih berkas yang sama lagi tetap dibaca.
            event.target.value = ''
          }}
        />
      </label>
    </div>
  )
}
