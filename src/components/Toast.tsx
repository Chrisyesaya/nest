import { AnimatePresence, motion } from 'motion/react'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { reasonOf } from '../failure'

type ToastContent = { message: string; onUndo?: () => Promise<void> }

const ToastContext = createContext<(toast: ToastContent) => void>(() => {})

export const useToast = () => useContext(ToastContext)

const VISIBLE_MS = 6_000

/** Kabar singkat setelah tindakan berhasil, dengan pilihan mengurungkan kalau bisa. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastContent | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  async function undo(action: () => Promise<void>) {
    setToast(null)
    try {
      await action()
    } catch (failure) {
      setToast({ message: `Belum diurungkan. ${reasonOf(failure)}`, onUndo: action })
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
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={() => undo(toast.onUndo!)}
                  className="min-h-touch rounded-group px-4 font-semibold -outline-offset-4 outline-surface hover:opacity-80"
                >
                  Urungkan
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext>
  )
}
