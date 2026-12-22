import { useEffect, useState } from 'react'
import { Cover } from './Cover'

// Kalau datanya cepat datang, tulisan yang hanya berkedip lebih mengganggu daripada membantu.
const QUIET_MS = 400

export function Loading() {
  const [isVisible, setIsVisible] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), QUIET_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <Cover title="Nest">
      <p role="status" className="text-center text-lead">
        {isVisible && 'Memuat datamu…'}
      </p>
    </Cover>
  )
}
