type Props = { share: number; isOver?: boolean; variant?: 'track' | 'plain' | 'panel' }

/** Batang pemakaian atau porsi. Hiasan bagi pembaca layar, karena angkanya selalu tertulis di sebelahnya. */
export function UsageBar({ share, isOver = false, variant = 'track' }: Props) {
  const track = { track: 'bg-separator', plain: '', panel: 'bg-surface/25' }[variant]
  const fill = variant === 'panel' ? 'bg-surface' : isOver ? 'bg-danger' : 'bg-accent'
  return (
    <span aria-hidden className={`block h-2 w-full overflow-hidden rounded-full ${track}`}>
      <span
        className={`block h-full rounded-full ${fill}`}
        style={{ width: `${Math.min(share, 1) * 100}%` }}
      />
    </span>
  )
}
