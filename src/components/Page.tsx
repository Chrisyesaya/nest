import type { ReactNode } from 'react'

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <title>{`${title} · Nest`}</title>
      <h1 className="mb-4 text-title font-bold tracking-tight">{title}</h1>
      {children}
    </>
  )
}
