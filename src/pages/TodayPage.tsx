import { Link } from 'react-router'
import { AnimatedRupiah } from '../components/AnimatedRupiah'
import { Group } from '../components/Group'
import { Page } from '../components/Page'
import { SpendingChart } from '../components/SpendingChart'
import { TransactionRows, useTransactionEditor } from '../components/TransactionRows'
import { dailyAllowance, periodSpending, spendingByDay } from '../finance/allowance'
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
  const amounts = spendingByDay(categories, transactions, today, payday)
  const latest = transactions.toSorted(compareNewest).slice(0, LATEST_COUNT)

  return (
    <Page title="Hari ini">
      <AllowanceSummary />
      <SpendingChart
        amounts={amounts}
        period={payPeriod(today, payday)}
        today={today}
      />
      <Group title="Terakhir dicatat">
        <TransactionRows transactions={latest} onSelect={edit} showDay />
        {latest.length === 0 && (
          <li className="px-4 py-3 text-ink-secondary">
            Belum ada transaksi. Tekan Catat, lalu ketik misalnya “kopi 25rb”.
          </li>
        )}
      </Group>
      <dl className="mt-6 flex min-h-touch flex-wrap items-center justify-between gap-x-4 rounded-group bg-surface px-4 py-2.5">
        <dt>Total saldo</dt>
        <dd className="font-semibold tabular-nums">
          {formatRupiah(totalBalance(accounts, transactions, today))}
        </dd>
      </dl>
      {sheet}
    </Page>
  )
}

function AllowanceSummary() {
  const { categories, transactions, today, payday } = useStore()
  const allowance = dailyAllowance(categories, transactions, today, payday)

  const { end } = payPeriod(today, payday)

  if (allowance.status === 'no-budget') {
    return (
      <div className="rounded-group bg-surface p-4">
        <p>Isi batas belanja dulu supaya Nest bisa menghitung jatah harianmu.</p>
        <Link
          to="/anggaran"
          className="mt-2 inline-flex min-h-touch items-center font-semibold text-accent hover:opacity-80"
        >
          Isi batas belanja
        </Link>
      </div>
    )
  }

  if (allowance.status === 'period-overspent') {
    return (
      <BigAmount
        label="Anggaran sampai gajian sudah lewat"
        amount={allowance.overspent}
        isOver
        detail={`Jatah harian mulai lagi saat gajian, ${formatShortDate(addDays(end, 1))}.`}
      />
    )
  }

  const remaining = formatRupiah(periodSpending(categories, transactions, today, payday).remaining)
  const days = countDays({ start: today, end })
  const isOver = allowance.amount < 0
  return (
    <BigAmount
      label={isOver ? 'Lewat dari jatah hari ini' : 'Masih aman dipakai'}
      amount={Math.abs(allowance.amount)}
      isOver={isOver}
      detail={
        days === 1
          ? `Sisa anggaran ${remaining}. Besok gajian.`
          : `Sisa anggaran ${remaining} untuk ${days} hari sampai gajian.`
      }
    />
  )
}

function BigAmount(props: { label: string; amount: number; isOver: boolean; detail: string }) {
  const size = props.amount >= 1_000_000 ? 'text-allowance-long' : 'text-allowance'
  const color = props.isOver ? 'text-danger' : ''
  return (
    <div>
      <p className="text-ink-secondary">{props.label}</p>
      <p className={`${size} ${color} font-bold tracking-tight break-words tabular-nums`}>
        <AnimatedRupiah amount={props.amount} />
      </p>
      <p className="mt-1 text-caption text-ink-secondary">{props.detail}</p>
    </div>
  )
}
