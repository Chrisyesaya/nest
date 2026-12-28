import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { Cover } from '../components/Cover'
import { Logo } from '../components/Logo'
import { RestoreForm } from '../components/RestoreForm'
import { Sheet } from '../components/Sheet'
import { isWipedWhenUnused } from '../device/storage'
import type { LocalDate, NestData } from '../finance/types'
import type { Restore } from '../store'
import { StartPage } from './StartPage'

const linkClass =
  'flex min-h-13 w-full items-center justify-center rounded-group border border-surface/40 px-4 font-semibold hover:bg-surface/10'

/** Halaman pertama untuk yang memakai Nest tanpa akun. */
export function WelcomePage({
  today,
  onStart,
  onRestore,
}: {
  today: LocalDate
  onStart: (data: NestData) => Promise<void>
  onRestore: Restore
}) {
  const [isStarting, setIsStarting] = useState(false)
  const [isRestoring, setIsRestoring] = useState(false)

  // Setelah semua data dihapus dari Pengaturan, atau cadangan dipulihkan, mulainya dari Hari ini.
  const navigate = useNavigate()
  useEffect(() => void navigate('/', { replace: true }), [navigate])

  if (isStarting) {
    return (
      <StartPage
        today={today}
        note="Catatanmu hanya tersimpan di perangkat ini."
        leave={{ label: 'Kembali', run: () => setIsStarting(false) }}
        onStart={onStart}
      />
    )
  }
  return (
    <Cover title="Nest">
      <div>
        <Logo className="size-14 rounded-group" />
        <h1 className="mt-6 text-figure font-bold">Nest</h1>
        <p className="mt-2 text-lead">Isi saldo dan tanggal gajianmu, lalu lihat berapa uang yang masih aman dipakai hari ini.</p>
      </div>
      {isWipedWhenUnused() && (
        <p className="rounded-group border border-surface/40 p-4">
          Pasang Nest dulu: tekan Bagikan, lalu Tambah ke Layar Utama, dan mulai dari sana. Di sini, browsermu menghapus
          semua catatan kalau Nest seminggu tidak dibuka.
        </p>
      )}
      <div className="flex flex-col gap-3">
        <Button variant="onPanel" onClick={() => setIsStarting(true)}>
          Mulai pakai
        </Button>
        {/* Bukan Link: demo dibuka sebagai halaman terpisah, tanpa akses ke datamu. */}
        <a href={`${import.meta.env.BASE_URL}demo`} className={linkClass}>
          Lihat contohnya dulu
        </a>
        <button type="button" onClick={() => setIsRestoring(true)} className={linkClass}>
          Pulihkan cadangan
        </button>
      </div>
      <p className="text-caption text-surface/85">
        Gratis dan tanpa akun. Catatanmu tersimpan di perangkat ini dan tidak dikirim ke mana pun.
      </p>
      <Sheet title="Pulihkan cadangan" open={isRestoring} onClose={() => setIsRestoring(false)}>
        <RestoreForm willReplace={false} onRestore={onRestore} onDone={() => {}} />
      </Sheet>
    </Cover>
  )
}
