import { useState } from 'react'
import { Button } from './Button'

/** Tombol hapus. Kalau ada akibat yang tidak bisa diurungkan, akibatnya ditunjukkan dulu dan diminta persetujuan. */
export function DeleteButton({
  label,
  consequence,
  isBusy,
  onDelete,
}: {
  label: string
  consequence?: string
  isBusy: boolean
  onDelete: () => void
}) {
  const [isAsking, setIsAsking] = useState(false)
  if (!isAsking) {
    return (
      <Button variant="danger" isBusy={isBusy} onClick={() => (consequence ? setIsAsking(true) : onDelete())}>
        {label}
      </Button>
    )
  }
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-3">
      <p role="alert" className="px-4 text-pretty">
        {consequence}
      </p>
      <Button variant="danger" isBusy={isBusy} onClick={onDelete}>
        {isBusy ? 'Menghapus…' : 'Ya, hapus'}
      </Button>
      <Button variant="quiet" isBusy={isBusy} onClick={() => setIsAsking(false)}>
        Batal
      </Button>
    </div>
  )
}
