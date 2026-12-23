import { useState } from 'react'
import { Outlet } from 'react-router'
import { hasServer } from '../server/config'
import { useStore } from '../store'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { Sheet } from './Sheet'
import { TabBar } from './TabBar'
import { TransactionForm } from './TransactionForm'
import { useBackup } from './useBackup'

export function Layout() {
  const { isDemo, backup, refreshProblem } = useStore()
  const saveBackup = useBackup()
  const [isAdding, setIsAdding] = useState(false)

  return (
    <>
      {/* Di HP pembungkus ini tidak ikut tata letak; tombol Catat duduk di tengah tab bar. */}
      <header className="max-md:contents md:fixed md:inset-y-0 md:left-0 md:flex md:w-60 md:flex-col md:gap-6 md:px-4 md:py-8">
        <p className="flex items-center gap-3 px-3 text-title font-bold max-md:hidden">
          <Logo className="size-8" />
          Nest
        </p>
        <TabBar />
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="fixed bottom-[calc(2rem-24px+env(safe-area-inset-bottom))] left-1/2 z-10 flex size-action -translate-x-1/2 items-center justify-center gap-2 rounded-full bg-accent font-semibold text-surface hover:brightness-90 active:brightness-75 md:static md:h-auto md:min-h-13 md:w-full md:translate-x-0 md:rounded-group"
        >
          <Icon path="M12 5v14M5 12h14" />
          <span className="max-md:sr-only">Catat</span>
        </button>
      </header>

      <main className="pb-[calc(6rem+env(safe-area-inset-bottom))] md:ml-60 md:min-h-dvh md:border-l md:border-separator md:pb-10">
        {refreshProblem && (
          <Notice
            message={`Data di layar mungkin belum terbaru. ${refreshProblem.reason}`}
            label="Coba lagi"
            onAct={refreshProblem.retry}
          />
        )}
        {backup?.isDue && (
          <Notice
            message="Catatanmu baru ada di perangkat ini. Cadangkan supaya tidak hilang."
            label="Cadangkan"
            onAct={() => saveBackup(backup)}
          />
        )}
        <Outlet />
        {isDemo && (
          <div className="mx-auto mt-8 max-w-prose px-4 text-center text-caption text-ink-secondary">
            <p>Mode demo. Semua data ini contoh, dan kembali seperti semula saat halaman dimuat ulang.</p>
            {!hasServer && (
              <a href={import.meta.env.BASE_URL} className="inline-flex min-h-touch items-center font-semibold text-accent">
                Pakai untuk uangmu sendiri
              </a>
            )}
          </div>
        )}
      </main>

      <Sheet title="Catat" open={isAdding} onClose={() => setIsAdding(false)}>
        <TransactionForm onDone={() => setIsAdding(false)} />
      </Sheet>
    </>
  )
}

/** Pemberitahuan yang tetap tampil di atas layar sampai ditindaklanjuti. */
function Notice({ message, label, onAct }: { message: string; label: string; onAct: () => void }) {
  return (
    <div
      role="status"
      className="flex items-center justify-between gap-4 bg-ink px-4 pt-[env(safe-area-inset-top)] text-caption text-surface md:px-8"
    >
      <span className="py-2.5">{message}</span>
      <button type="button" onClick={onAct} className="min-h-touch shrink-0 font-semibold outline-surface hover:opacity-80">
        {label}
      </button>
    </div>
  )
}
