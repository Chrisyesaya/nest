import { type PointerEvent, useState } from 'react'
import { formatRupiah } from '../finance/rupiah'

type Props = {
  /** Belanja per hari, dari tanggal 1 sampai hari ini. */
  amounts: number[]
  daysInMonth: number
  /** Misalnya "Desember 2026". */
  month: string
}

export function SpendingChart({ amounts, daysInMonth, month }: Props) {
  const today = amounts.length
  const [picked, setPicked] = useState<number | null>(null)
  const day = Math.min(picked ?? today, today)
  const amount = amounts[day - 1] ?? 0
  const highest = Math.max(...amounts, 1)
  const dayLabel = day === today ? 'Hari ini' : `${day} ${month.split(' ')[0]}`

  const pickAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const position = Math.ceil(((event.clientX - box.left) / box.width) * daysInMonth)
    setPicked(Math.min(Math.max(position, 1), today))
  }

  return (
    <section aria-label="Belanja per hari" className="mt-8 rounded-group bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-semibold">Belanja per hari</h2>
        <p className="text-caption text-ink-secondary tabular-nums">
          {dayLabel} <span className="font-semibold text-ink">{formatRupiah(amount)}</span>
        </p>
      </div>

      <div
        className="relative mt-4 outline-offset-4 outline-accent has-focus-visible:outline-2"
        onPointerMove={pickAt}
        onPointerLeave={() => setPicked(null)}
      >
        <div aria-hidden className="flex h-24 items-end gap-0.5 border-b border-separator">
          {Array.from({ length: daysInMonth }, (_, index) => {
            const color = index >= today ? 'bg-separator' : index + 1 === day ? 'bg-ink' : 'bg-accent'
            return (
              <div
                key={index}
                className={`min-h-0.5 flex-1 rounded-t-bar ${color}`}
                style={{ height: `${((amounts[index] ?? 0) / highest) * 100}%` }}
              />
            )
          })}
        </div>
        {/* Slider bawaan browser di atas grafik, supaya tiap hari bisa dibaca lewat sentuhan, mouse, dan keyboard. */}
        <input
          type="range"
          min={1}
          max={daysInMonth}
          value={day}
          onChange={(event) => setPicked(Math.min(Number(event.target.value), today))}
          aria-label="Pilih tanggal"
          aria-valuetext={`${dayLabel}, ${formatRupiah(amount)}`}
          className="absolute inset-0 size-full cursor-pointer touch-pan-y opacity-0"
        />
      </div>

      <div aria-hidden className="mt-1 flex justify-between text-caption text-ink-secondary">
        <span>1</span>
        <span>{daysInMonth}</span>
      </div>
      <p className="mt-2 text-caption text-ink-secondary">Tagihan tetap tidak ikut dihitung.</p>
    </section>
  )
}
