import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { reasonOf } from '../failure'

export type ToastContent = {
  message: string
  /** Tombol di samping pesannya, misalnya Urungkan. */
  action?: { label: string; run: () => Promise<void> }
  /** Tetap tampil sampai ditindaklanjuti atau ditutup, misalnya karena gagal menyimpan. */
  isProblem?: boolean
}

export const undo = (run: () => Promise<void>) => ({ label: 'Urungkan', run })

const ToastContext = createContext<(toast: ToastContent) => void>(() => {})

export const useToast = () => useContext(ToastContext)

const VISIBLE_MS = 6_000

/** Kabar singkat setelah suatu tindakan, dengan satu pilihan lanjutan kalau ada. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastContent | null>(null)
  // Dipisah, supaya kabar berhasil tidak pernah menggeser yang belum tersimpan.
  const [problems, setProblems] = useState<ToastContent[]>([])

  const show = useCallback((content: ToastContent) => {
    if (content.isProblem) setProblems((current) => [...current, content])
    else setToast(content)
  }, [])

  function dismiss(content: ToastContent) {
    setProblems((current) => current.filter((item) => item !== content))
    setToast((current) => (current === content ? null : current))
  }

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  async function act(content: ToastContent) {
    dismiss(content)
    try {
      await content.action!.run()
    } catch (failure) {
      show({ message: `Belum berhasil. ${reasonOf(failure)}`, action: content.action, isProblem: true })
    }
  }

  return (
    <ToastContext value={show}>
      {children}
      {/* Di HP tepat di atas tab bar. */}
      <div
        role="status"
        className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:right-8 md:bottom-8 md:left-auto md:w-96"
      >
        <AnimatePresence>
          {[...problems, ...(toast ? [toast] : [])].map((content) => (
            <ToastCard
              key={keyOf(content)}
              content={content}
              onDismiss={() => dismiss(content)}
              onAct={() => act(content)}
            />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext>
  )
}

function ToastCard({
  content: { message, action, isProblem },
  onDismiss,
  onAct,
}: {
  content: ToastContent
  onDismiss: () => void
  onAct: () => void
}) {
  // Kabar yang sedang menghilang tidak boleh ditekan lagi, supaya Urungkan tidak mengenai tindakan sebelumnya.
  const isPresent = useIsPresent()
  return (
    <motion.div
      inert={!isPresent}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="mt-2 flex min-h-14 flex-wrap items-center justify-end gap-x-2 rounded-group bg-ink px-4 text-caption text-surface has-[button]:pr-0"
    >
      <span className="min-w-0 grow basis-40 py-2 break-words">{message}</span>
      {isProblem && <ToastButton label="Tutup" onClick={onDismiss} />}
      {action && <ToastButton label={action.label} onClick={onAct} />}
    </motion.div>
  )
}

function ToastButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-touch shrink-0 rounded-group px-4 font-semibold -outline-offset-4 outline-surface hover:opacity-80"
    >
      {label}
    </button>
  )
}

const keys = new WeakMap<ToastContent, number>()
let lastKey = 0

/** Isinya bisa sama persis, jadi kuncinya mengikuti objeknya. */
function keyOf(content: ToastContent): number {
  if (!keys.has(content)) keys.set(content, ++lastKey)
  return keys.get(content)!
}
