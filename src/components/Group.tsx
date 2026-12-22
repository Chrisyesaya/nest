import { type ReactNode, useId } from 'react'

/** Daftar dalam grup bersudut 12 px, dengan garis pemisah tipis. */
export function Group({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="mt-8">
      <h2 id={titleId} className="mb-2 px-4 font-semibold">
        {title}
      </h2>
      <ul className="divide-y divide-separator overflow-hidden rounded-group bg-surface">
        {children}
      </ul>
    </section>
  )
}

/** Untuk tombol atau link yang mengisi satu baris daftar. */
export const rowClass =
  'flex min-h-touch w-full items-center justify-between gap-4 px-4 py-2.5 text-left -outline-offset-2 hover:bg-canvas/60 active:bg-canvas'
