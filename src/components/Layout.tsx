import { useState } from 'react'
import { Outlet } from 'react-router'
import { Sheet } from './Sheet'
import { TabBar } from './TabBar'
import { TransactionForm } from './TransactionForm'

export function Layout() {
  const [isAdding, setIsAdding] = useState(false)

  return (
    <>
      {/* Di HP pembungkus ini tidak ikut tata letak; tab bar dan tombol tambah melayang sendiri. */}
      <div className="max-md:contents md:fixed md:inset-y-0 md:left-0 md:flex md:w-60 md:flex-col md:gap-6 md:border-r md:border-separator md:px-3 md:py-8">
        <p className="px-3 font-semibold max-md:hidden">Nest</p>
        <TabBar />
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] flex size-14 items-center justify-center rounded-full bg-accent font-semibold text-surface hover:opacity-90 active:opacity-80 md:static md:h-auto md:min-h-touch md:w-full md:rounded-group"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-6 md:hidden"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="max-md:sr-only">Catat</span>
        </button>
      </div>

      <main className="px-4 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(9rem+env(safe-area-inset-bottom))] md:ml-60 md:px-10 md:pb-10">
        <div className="mx-auto max-w-2xl">
          <Outlet />
          <p className="mt-8 px-4 text-center text-caption text-ink-secondary">
            Mode demo. Semua data ini contoh, dan kembali seperti semula saat halaman dimuat ulang.
          </p>
        </div>
      </main>

      <Sheet title="Catat" open={isAdding} onClose={() => setIsAdding(false)}>
        <TransactionForm onDone={() => setIsAdding(false)} />
      </Sheet>
    </>
  )
}
