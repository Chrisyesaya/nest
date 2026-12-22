import type { ReactNode } from 'react'

/** Beberapa isian dalam satu grup, dengan judul di atas dan penjelasan singkat di bawah. */
export function FormSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-bold">{title}</h2>
      <div className="divide-y divide-separator rounded-group bg-surface">{children}</div>
      {hint && <p className="mt-2 px-4 text-caption text-pretty text-ink-secondary">{hint}</p>}
    </section>
  )
}
