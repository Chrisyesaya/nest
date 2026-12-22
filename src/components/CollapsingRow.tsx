import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

/** Baris daftar yang menutup saat dihapus. Dipakai di dalam AnimatePresence. */
export function CollapsingRow({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion()
  return (
    <motion.li
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.25, ease: [0.32, 0.72, 0, 1] }}
      className="overflow-hidden"
    >
      {children}
    </motion.li>
  )
}
