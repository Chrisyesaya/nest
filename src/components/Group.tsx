import { type ReactNode, useId } from 'react'

/** Daftar dalam satu grup bersudut membulat, dengan garis pemisah tipis. */
export function Group({
  title,
  isTitleBeside = false,
  children,
}: {
  title: string
  /** Di layar lebar, judul pindah ke kiri daftar. */
  isTitleBeside?: boolean
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      className={isTitleBeside ? 'lg:grid lg:grid-cols-[12rem_1fr] lg:items-start' : ''}
    >
      <h2 id={titleId} className={`mb-2 font-bold ${isTitleBeside ? 'lg:py-3' : ''}`}>
        {title}
      </h2>
      <ul className="divide-y divide-separator overflow-hidden rounded-group bg-surface">
        {children}
      </ul>
    </section>
  )
}

/** Untuk tombol atau link yang mengisi satu baris daftar. Nominalnya turun ke bawah kalau tidak muat. */
export const rowClass =
  'flex min-h-touch w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-left -outline-offset-2 hover:bg-canvas/60 active:bg-canvas'
