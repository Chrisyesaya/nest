import type { ComponentProps } from 'react'

const variants = {
  // Digelapkan, bukan ditransparankan, supaya kontras tulisannya tetap cukup.
  primary: 'bg-accent font-semibold text-surface hover:brightness-90 active:brightness-75',
  danger: 'bg-surface font-semibold text-danger hover:bg-surface/60 active:bg-separator',
  /** Pilihan kedua di sebelah tombol utama. */
  quiet: 'bg-surface font-semibold text-accent hover:bg-surface/60 active:bg-separator',
  /** Di atas panel warna. */
  onPanel: 'bg-surface font-semibold text-panel hover:opacity-90 active:opacity-80',
}

export function Button({
  variant = 'primary',
  isBusy = false,
  onClick,
  ...props
}: Omit<ComponentProps<'button'>, 'className'> & {
  variant?: keyof typeof variants
  /** Tetap bisa difokus supaya pembaca layar tidak kehilangan tempat, tapi tidak bisa ditekan. */
  isBusy?: boolean
}) {
  return (
    <button
      type="button"
      aria-disabled={isBusy}
      onClick={(event) => (isBusy ? event.preventDefault() : onClick?.(event))}
      className={`min-h-13 w-full rounded-group px-4 py-2.5 aria-disabled:cursor-wait aria-disabled:opacity-60 ${variants[variant]}`}
      {...props}
    />
  )
}
