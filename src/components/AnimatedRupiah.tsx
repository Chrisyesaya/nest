import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { formatRupiah } from '../finance/rupiah'

/** Angka yang bergerak halus ke nilai baru. Nilai pertama langsung tampil tanpa gerakan. */
export function AnimatedRupiah({ amount }: { amount: number }) {
  const shown = useMotionValue(amount)
  const text = useTransform(shown, (value) => formatRupiah(Math.round(value)))
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) {
      shown.set(amount)
      return
    }
    const animation = animate(shown, amount, { duration: 0.6, ease: [0.32, 0.72, 0, 1] })
    return () => animation.stop()
  }, [amount, reducedMotion, shown])

  return (
    <>
      <motion.span aria-hidden>{text}</motion.span>
      <span className="sr-only">{formatRupiah(amount)}</span>
    </>
  )
}
