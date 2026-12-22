import { Link } from 'react-router'
import { AnimatedRupiah } from '../components/AnimatedRupiah'
import { Group } from '../components/Group'
import { Page, PanelFigure } from '../components/Page'
import { SpendingChart } from '../components/SpendingChart'
import { TransactionRows, useTransactionEditor } from '../components/TransactionRows'
import { type Allowance, dailyAllowance, periodSpending, spendingByDay } from '../finance/allowance'
import { totalBalance } from '../finance/balance'
import { addDays, countDays, payPeriod } from '../finance/date'
import { compareNewest } from '../finance/filter'
import { formatRupiah } from '../finance/rupiah'
import { formatShortDate } from '../format'
import { useStore } from '../store'

const LATEST_COUNT = 5

export function TodayPage() {
  const { accounts, categories, transactions, today, payday } = useStore()
  const { edit, sheet } = useTransactionEditor()
  const allowance = dailyAllowance(categories, transactions, today, payday)
  const latest = transactions.toSorted(compareNewest).slice(0, LATEST_COUNT)
  const isOver =
    allowance.status === 'period-overspent' ||
    (allowance.status === 'available' && allowance.amount < 0)

  return (
    <Page
      title="Hari ini"
      isOver={isOver}
      panel={
        <div className="grid gap-8 lg:grid-cols-2 lg:items-end">
          <AllowanceSummary allowance={allowance} />
          <SpendingChart
            amounts={spendingByDay(categories, transactions, today, payday)}
            period={payPeriod(today, payday)}
            today={today}
          />
        </div>
      }
    >
      <Group title="Terakhir dicatat">
        <TransactionRows transactions={latest} onSelect={edit} showDay />
        {latest.length === 0 && (
          <li className="px-4 py-3 text-ink-secondary">
            Belum ada transaksi. Tekan Catat, lalu ketik misalnya “kopi 25rb”.
          </li>
        )}
      </Group>
      <dl className="flex min-h-touch flex-wrap items-center justify-between gap-x-4 rounded-group bg-surface px-4 py-3">
        <dt className="font-medium">Total saldo</dt>
        <dd className="font-semibold tabular-nums">
          {formatRupiah(totalBalance(accounts, transactions, today))}
        </dd>
      </dl>
      {sheet}
    </Page>
  )
}

function AllowanceSummary({ allowance }: { allowance: Allowance }) {
  const { categories, transactions, today, payday } = useStore()
  const { end } = payPeriod(today, payday)

  if (allowance.status === 'no-budget') {
    return (
      <div>
        <p className="text-lead">Isi batas belanja dulu supaya Nest bisa menghitung jatah harianmu.</p>
        <Link
          to="/anggaran"
          className="mt-4 inline-flex min-h-touch items-center rounded-group bg-surface px-4 font-semibold text-accent hover:opacity-90"
        >
          Isi batas belanja
        </Link>
      </div>
    )
  }

  if (allowance.status === 'period-overspent') {
    return (
      <AllowanceFigure
        label="Anggaran sampai gajian sudah lewat"
        amount={allowance.overspent}
        detail={`Jatah harian mulai lagi saat gajian, ${formatShortDate(addDays(end, 1))}.`}
      />
    )
  }

  const remaining = formatRupiah(periodSpending(categories, transactions, today, payday).remaining)
  const days = countDays({ start: today, end })
  return (
    <AllowanceFigure
      label={allowance.amount < 0 ? 'Lewat dari jatah hari ini' : 'Masih aman dipakai'}
      amount={Math.abs(allowance.amount)}
      detail={
        days === 1
          ? `Sisa anggaran ${remaining}. Besok gajian.`
          : `Sisa anggaran ${remaining} untuk ${days} hari sampai gajian.`
      }
    />
  )
}

function AllowanceFigure({ label, amount, detail }: { label: string; amount: number; detail: string }) {
  return (
    <PanelFigure
      label={label}
      detail={detail}
      size={amount >= 1_000_000 ? 'text-figure' : 'text-allowance'}
    >
      <AnimatedRupiah amount={amount} />
    </PanelFigure>
  )
}
