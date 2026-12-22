import { Link, useSearchParams } from 'react-router'
import { Group, rowClass } from '../components/Group'
import { Icon } from '../components/Icon'
import { Page, PanelFigure } from '../components/Page'
import { UsageBar } from '../components/UsageBar'
import { isValidDate } from '../finance/date'
import { uncategorized } from '../finance/filter'
import { monthReport, type ReportRow } from '../finance/report'
import { formatRupiah } from '../finance/rupiah'
import type { Category } from '../finance/types'
import { formatMonth } from '../format'
import { useStore } from '../store'

export function ReportPage() {
  const { categories, transactions, today } = useStore()
  const [params, setParams] = useSearchParams()

  const latest = today.slice(0, 7)
  const oldest = transactions.reduce(
    (month, { date }) => (date.slice(0, 7) < month ? date.slice(0, 7) : month),
    latest,
  )
  const requested = params.get('bulan') ?? latest
  // Alamat bisa diketik sembarangan, jadi bulan yang tidak sah kembali ke bulan ini.
  const isKnown = isValidDate(`${requested}-01`) && requested >= oldest && requested <= latest
  const month = isKnown ? requested : latest
  const goTo = (next: string) => setParams({ bulan: next }, { replace: true })

  const { income, expense } = monthReport(categories, transactions, month, today)
  const difference = income.total - expense.total

  return (
    <Page
      title="Laporan"
      panel={
        <>
          <div className="-mx-3 mb-4 flex items-center justify-between gap-2 md:justify-start">
            <MonthButton label="Bulan sebelumnya" path="m15 5-7 7 7 7" disabled={month <= oldest} onClick={() => goTo(shiftMonth(month, -1))} />
            <p aria-live="polite" className="min-w-0 text-center text-lead font-semibold md:min-w-48">
              {formatMonth(month)}
            </p>
            <MonthButton label="Bulan berikutnya" path="m9 5 7 7-7 7" disabled={month >= latest} onClick={() => goTo(shiftMonth(month, 1))} />
          </div>
          <PanelFigure
            label="Uang keluar"
            detail={`Masuk ${formatRupiah(income.total)}, ${difference < 0 ? 'kurang' : 'sisa'} ${formatRupiah(Math.abs(difference))}`}
          >
            {formatRupiah(expense.total)}
          </PanelFigure>
        </>
      }
    >
      {expense.total + income.total === 0 && (
        <p className="rounded-group bg-surface p-4 text-ink-secondary">
          Belum ada uang masuk atau keluar di bulan ini.
        </p>
      )}
      <div className="grid gap-8 empty:hidden lg:grid-cols-2 lg:items-start">
        {expense.total > 0 && <Breakdown title="Pengeluaran per kategori" type="expense" month={month} {...expense} />}
        {income.total > 0 && <Breakdown title="Pemasukan per kategori" type="income" month={month} {...income} />}
      </div>
    </Page>
  )
}

/** Tiap baris membuka transaksi kategori itu di bulan yang sama. */
function Breakdown({
  title,
  type,
  month,
  total,
  rows,
}: {
  title: string
  type: Category['type']
  month: string
  total: number
  rows: ReportRow[]
}) {
  return (
    <Group title={title}>
      {rows.map(({ category, amount }) => (
        <li key={category?.id ?? ''}>
          <Link
            to={`/transaksi?${new URLSearchParams({ kategori: category?.id ?? uncategorized(type), bulan: month })}`}
            className={`${rowClass} flex-col items-stretch! gap-2!`}
          >
            <span className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-medium">{category?.name ?? 'Tanpa kategori'}</span>
              <span className="font-semibold tabular-nums">{formatRupiah(amount)}</span>
            </span>
            <UsageBar share={amount / total} variant="plain" />
          </Link>
        </li>
      ))}
    </Group>
  )
}

function MonthButton({ label, path, ...props }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-group hover:bg-surface/15 disabled:pointer-events-none disabled:opacity-35"
      {...props}
    >
      <Icon path={path} />
    </button>
  )
}

function shiftMonth(month: string, step: number): string {
  const [year, number] = month.split('-').map(Number)
  const index = year! * 12 + number! - 1 + step
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}
