import { AnimatePresence, motion } from 'motion/react'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { reasonOf } from '../failure'

export type ToastContent = {
  message: string
  /** Tombol di samping pesannya, misalnya Urungkan. */
  action?: { label: string; run: () => Promise<void> }
  /** Masalah tampil lebih lama, supaya tidak terlewat. */
  isProblem?: boolean
}

export const undo = (run: () => Promise<void>) => ({ label: 'Urungkan', run })

const ToastContext = createContext<(toast: ToastContent) => void>(() => {})

export const useToast = () => useContext(ToastContext)

const VISIBLE_MS = 6_000
const PROBLEM_MS = 30_000

/** Kabar singkat setelah suatu tindakan, dengan satu pilihan lanjutan kalau ada. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastContent | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.isProblem ? PROBLEM_MS : VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  async function act(action: NonNullable<ToastContent['action']>) {
    setToast(null)
    try {
      await action.run()
    } catch (failure) {
      setToast({ message: `Belum berhasil. ${reasonOf(failure)}`, action, isProblem: true })
    }
  }

  return (
    <ToastContext value={setToast}>
      {children}
      {/* Di HP tepat di atas tab bar. */}
      <div
        role="status"
        className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:right-8 md:bottom-8 md:left-auto md:w-96"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-14 items-center justify-between gap-2 rounded-group bg-ink px-4 text-caption text-surface has-[button]:pr-0"
            >
              <span className="min-w-0 py-2 break-words">{toast.message}</span>
              {toast.action && (
                <button
                  type="button"
                  onClick={() => act(toast.action!)}
                  className="min-h-touch shrink-0 rounded-group px-4 font-semibold -outline-offset-4 outline-surface hover:opacity-80"
                >
                  {toast.action.label}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext>
  )
}
