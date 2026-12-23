import { useState } from 'react'
import { Button } from '../components/Button'
import { Cover } from '../components/Cover'
import { RestoreForm } from '../components/RestoreForm'
import { Sheet } from '../components/Sheet'
import type { Restore } from '../store'

/** Data di perangkat ini ada, tapi isinya rusak. Tidak ada yang diubah sampai penggunanya memilih. */
export function BrokenDataPage({ onDownload, onRestore }: { onDownload: () => void; onRestore: Restore }) {
  const [isRestoring, setIsRestoring] = useState(false)
  return (
    <Cover title="Belum terbuka">
      <div role="alert">
        <h1 className="text-title font-bold">Isi datamu rusak</h1>
        <p className="mt-2">
          Datanya masih ada di perangkat ini dan tidak diubah, tapi tidak dihitung supaya angkanya tidak salah. Unduh dulu
          datanya, lalu pulihkan cadangan terakhirmu.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <Button variant="onPanel" onClick={() => setIsRestoring(true)}>
          Pulihkan cadangan
        </Button>
        <button
          type="button"
          onClick={onDownload}
          className="min-h-13 w-full rounded-group border border-surface/40 px-4 font-semibold hover:bg-surface/10"
        >
          Unduh data yang rusak
        </button>
      </div>
      <Sheet title="Pulihkan cadangan" open={isRestoring} onClose={() => setIsRestoring(false)}>
        <RestoreForm willReplace onRestore={onRestore} onDone={() => {}} />
      </Sheet>
    </Cover>
  )
}
