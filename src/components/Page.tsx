import type { ReactNode } from 'react'
import { ProfileLink } from './ProfileLink'

/** Panel berwarna berisi judul dan hal terpenting di layar itu, lalu isinya di bawah. */
export function Page({
  title,
  panel,
  isOver = false,
  isNarrow = false,
  children,
}: {
  title: string
  panel: ReactNode
  /** Panel menjadi merah kalau anggarannya lewat. */
  isOver?: boolean
  /** Untuk layar yang isinya formulir atau satu daftar. */
  isNarrow?: boolean
  children: ReactNode
}) {
  const widthClass = `mx-auto w-full px-4 md:px-8 ${isNarrow ? 'max-w-2xl' : 'max-w-5xl'}`
  return (
    <>
      <title>{`${title} · Nest`}</title>
      <header
        data-panel
        className={`pt-[calc(1.25rem+env(safe-area-inset-top))] pb-6 text-surface md:pt-8 md:pb-8 ${isOver ? 'bg-panel-over' : 'bg-panel'}`}
      >
        <div className={widthClass}>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h1 className="text-title font-bold">{title}</h1>
            <ProfileLink />
          </div>
          {panel}
        </div>
      </header>
      <div className={`${widthClass} flex flex-col gap-8 pt-6 md:pt-8`}>{children}</div>
    </>
  )
}

/** Satu angka utama di panel, dengan keterangan di atas dan di bawahnya. */
export function PanelFigure({
  label,
  detail,
  size = 'text-figure',
  children,
}: {
  label: ReactNode
  detail: ReactNode
  size?: 'text-figure' | 'text-allowance'
  children: ReactNode
}) {
  return (
    <div>
      <p className="font-medium">{label}</p>
      <p className={`${size} mt-1 font-bold tracking-tight break-words tabular-nums`}>{children}</p>
      <p className="mt-2 text-caption text-pretty text-surface/85 tabular-nums">{detail}</p>
    </div>
  )
}
