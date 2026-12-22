/** Batang pemakaian. Hiasan bagi pembaca layar, karena angkanya selalu tertulis di sebelahnya. */
export function UsageBar({ share, isOver = false }: { share: number; isOver?: boolean }) {
  return (
    <span aria-hidden className="block h-1.5 w-full overflow-hidden rounded-full bg-separator">
      <span
        className={`block h-full rounded-full ${isOver ? 'bg-danger' : 'bg-accent'}`}
        style={{ width: `${Math.min(share, 1) * 100}%` }}
      />
    </span>
  )
}
