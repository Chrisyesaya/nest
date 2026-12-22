import type { ReactNode } from 'react'

/** Satu layar penuh sebelum datanya terbuka: masuk, memuat, dan gagal memuat. */
export function Cover({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main data-panel className="flex min-h-dvh bg-panel px-6 py-12 text-surface">
      <title>{title === 'Nest' ? title : `${title} · Nest`}</title>
      <div className="m-auto flex w-full max-w-sm flex-col gap-6">{children}</div>
    </main>
  )
}
