import type { ComponentProps } from 'react'

const variants = {
  primary: 'bg-accent font-semibold text-surface hover:opacity-90 active:opacity-80',
  danger: 'bg-surface font-semibold text-danger hover:bg-surface/60 active:bg-separator',
}

export function Button({
  variant = 'primary',
  ...props
}: Omit<ComponentProps<'button'>, 'className'> & { variant?: keyof typeof variants }) {
  return (
    <button
      type="button"
      className={`min-h-13 w-full rounded-group px-4 py-2.5 ${variants[variant]}`}
      {...props}
    />
  )
}
