import { type ReactNode, useState } from 'react'
import { CategoryForm } from '../components/CategoryForm'
import { Group, rowClass } from '../components/Group'
import { Page, PanelFigure } from '../components/Page'
import { Sheet } from '../components/Sheet'
import { UsageBar } from '../components/UsageBar'
import { periodSpending } from '../finance/allowance'
import { type CategoryUsage, categoryUsage } from '../finance/budget'
import { payPeriod } from '../finance/date'
import { formatRupiah } from '../finance/rupiah'
import type { Category } from '../finance/types'
import { formatShortDate } from '../format'
import { useStore } from '../store'

export function BudgetPage() {
  const { categories, transactions, today, payday } = useStore()
  const [editing, setEditing] = useState<{ category?: Category } | null>(null)
  const edit = (category: Category) => setEditing({ category })
  const { spending, bills, uncategorized } = categoryUsage(categories, transactions, today, payday)
  const { start, end } = payPeriod(today, payday)
  const { budget, remaining } = periodSpending(categories, transactions, today, payday)
  const close = () => setEditing(null)

  return (
    <Page
      title="Anggaran"
      isOver={budget > 0 && remaining < 0}
      panel={
        budget === 0 ? (
          <p className="text-lead">Belum ada batas belanja. Pilih kategori untuk mengisinya.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <PanelFigure
              label={remaining < 0 ? 'Lewat dari anggaran belanja' : 'Sisa anggaran belanja'}
              detail={`dari ${formatRupiah(budget)}, ${formatShortDate(start)} sampai ${formatShortDate(end)}`}
            >
              {formatRupiah(Math.abs(remaining))}
            </PanelFigure>
            <UsageBar share={1 - remaining / budget} variant="panel" />
          </div>
        )
      }
    >
      <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
      <Group title="Belanja harian">
        {spending.map((usage) => (
          <UsageRow key={usage.category.id} usage={usage} onSelect={edit}>
            <SpendingStatus {...usage} />
          </UsageRow>
        ))}
        {uncategorized > 0 && (
          <li className="flex min-h-touch items-center justify-between gap-4 px-4 py-2.5">
            <span>Tanpa kategori</span>
            <span className="text-ink-secondary tabular-nums">{formatRupiah(uncategorized)}</span>
          </li>
        )}
        <li>
          <button type="button" onClick={() => setEditing({})} className={`${rowClass} font-semibold text-accent`}>
            Tambah kategori
          </button>
        </li>
      </Group>

      <Group title="Tagihan tetap">
        {bills.map((usage) => (
          <UsageRow key={usage.category.id} usage={usage} onSelect={edit}>
            <BillStatus {...usage} />
          </UsageRow>
        ))}
        {bills.length === 0 && (
          <li className="px-4 py-3 text-ink-secondary">
            Belum ada. Pilih kategori di atas, lalu tandai sebagai tagihan tetap.
          </li>
        )}
      </Group>
      </div>

      <Sheet title={editing?.category ? 'Ubah kategori' : 'Tambah kategori'} open={editing !== null} onClose={close}>
        {editing && <CategoryForm category={editing.category} onDone={close} />}
      </Sheet>
    </Page>
  )
}

function UsageRow({
  usage: { category, spent },
  onSelect,
  children,
}: {
  usage: CategoryUsage
  onSelect: (category: Category) => void
  children: ReactNode
}) {
  const limit = category.monthlyLimit
  return (
    <li>
      <button type="button" onClick={() => onSelect(category)} className={`${rowClass} flex-col items-stretch! gap-2!`}>
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="font-medium">{category.name}</span>
          <span className="tabular-nums">{children}</span>
        </span>
        {limit !== null && !category.isFixed && <UsageBar share={spent / limit} isOver={spent > limit} />}
        <span className="text-caption text-ink-secondary tabular-nums">
          {limit === null
            ? `Terpakai ${formatRupiah(spent)}`
            : `${formatRupiah(spent)} dari ${formatRupiah(limit)}`}
        </span>
      </button>
    </li>
  )
}

function SpendingStatus({ category: { monthlyLimit }, spent }: CategoryUsage) {
  if (monthlyLimit === null) return <span className="text-ink-secondary">belum ada batas</span>
  if (spent > monthlyLimit) return <Over amount={spent - monthlyLimit} />
  return <span className="font-semibold">{`sisa ${formatRupiah(monthlyLimit - spent)}`}</span>
}

function BillStatus({ category: { monthlyLimit }, spent }: CategoryUsage) {
  if (spent === 0) return <span className="font-semibold">belum dibayar</span>
  if (monthlyLimit !== null && spent > monthlyLimit) return <Over amount={spent - monthlyLimit} />
  const isPartial = monthlyLimit !== null && spent < monthlyLimit
  return <span className="text-ink-secondary">{isPartial ? 'dibayar sebagian' : 'lunas'}</span>
}

function Over({ amount }: { amount: number }) {
  return <span className="font-semibold text-danger">{`lewat ${formatRupiah(amount)}`}</span>
}
