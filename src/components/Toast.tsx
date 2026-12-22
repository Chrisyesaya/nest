import { AnimatePresence, motion } from 'motion/react'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'

type ToastContent = { message: string; onUndo: () => void }

const ToastContext = createContext<(toast: ToastContent) => void>(() => {})

export const useToast = () => useContext(ToastContext)

const VISIBLE_MS = 6_000

/** Kabar singkat setelah tindakan berhasil, dengan pilihan mengurungkan. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastContent | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={setToast}>
      {children}
      {/* Di HP sejajar dengan tombol tambah, jadi tidak menutupinya. */}
      <div
        role="status"
        className="fixed right-22 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-4 md:right-10 md:bottom-10 md:left-auto md:w-96"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-14 items-center justify-between gap-2 rounded-group bg-ink pl-4 text-caption text-surface"
            >
              <span className="min-w-0 py-2 break-words">{toast.message}</span>
              <button
                type="button"
                onClick={() => {
                  toast.onUndo()
                  setToast(null)
                }}
                className="min-h-touch rounded-group px-4 font-semibold -outline-offset-4 outline-surface hover:opacity-80"
              >
                Urungkan
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext>
  )
}
