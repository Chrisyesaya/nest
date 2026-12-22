import { Link, useSearchParams } from 'react-router'
import { Group, rowClass } from '../components/Group'
import { Page } from '../components/Page'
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
    <Page title="Laporan">
      <div className="flex items-center justify-between rounded-group bg-surface">
        <MonthButton label="Bulan sebelumnya" path="M10 3 5 8l5 5" disabled={month <= oldest} onClick={() => goTo(shiftMonth(month, -1))} />
        <p aria-live="polite" className="min-w-0 text-center font-semibold">
          {formatMonth(month)}
        </p>
        <MonthButton label="Bulan berikutnya" path="m6 3 5 5-5 5" disabled={month >= latest} onClick={() => goTo(shiftMonth(month, 1))} />
      </div>

      <dl className="mt-4 divide-y divide-separator rounded-group bg-surface">
        <Total label="Masuk" amount={income.total} />
        <Total label="Keluar" amount={expense.total} />
        <Total label={difference < 0 ? 'Kurang' : 'Sisa'} amount={Math.abs(difference)} isStrong />
      </dl>

      {expense.total + income.total === 0 && (
        <p className="mt-8 rounded-group bg-surface p-4 text-ink-secondary">
          Belum ada uang masuk atau keluar di bulan ini.
        </p>
      )}
      {expense.total > 0 && <Breakdown title="Pengeluaran per kategori" type="expense" month={month} {...expense} />}
      {income.total > 0 && <Breakdown title="Pemasukan per kategori" type="income" month={month} {...income} />}
    </Page>
  )
}

function Total({ label, amount, isStrong }: { label: string; amount: number; isStrong?: boolean }) {
  return (
    <div className={`flex min-h-touch flex-wrap items-center justify-between gap-x-4 px-4 ${isStrong ? 'font-semibold' : ''}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{formatRupiah(amount)}</dd>
    </div>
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
              <span>{category?.name ?? 'Tanpa kategori'}</span>
              <span className="tabular-nums">{formatRupiah(amount)}</span>
            </span>
            <UsageBar share={amount / total} hasTrack={false} />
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
      className="flex size-touch shrink-0 items-center justify-center rounded-group text-accent hover:opacity-80 disabled:text-separator"
      {...props}
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </button>
  )
}

function shiftMonth(month: string, step: number): string {
  const [year, number] = month.split('-').map(Number)
  const index = year! * 12 + number! - 1 + step
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}
