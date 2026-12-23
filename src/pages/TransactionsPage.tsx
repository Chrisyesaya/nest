import { type ComponentProps, useEffect, useState } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router'
import { Chevron } from '../components/fields'
import { Group } from '../components/Group'
import { Page } from '../components/Page'
import { TransactionRows, useTransactionEditor } from '../components/TransactionRows'
import { filterTransactions, groupByDate, TRANSFERS, uncategorized } from '../finance/filter'
import { formatDay, formatMonth } from '../format'
import { useStore } from '../store'

const PAGE_SIZE = 50

/** Filter disimpan di alamat, supaya Laporan bisa membuka transaksi dari satu kategori. */
export function TransactionsPage() {
  const { accounts, categories, transactions, today } = useStore()
  const { edit, sheet } = useTransactionEditor()
  const [params, setParams] = useSearchParams()
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const get = (name: string) => params.get(name) ?? ''
  // Alamat diperbarui belakangan. Kalau kolomnya menunggu alamat, huruf yang diketik cepat hilang.
  const [text, setText] = useState(get('cari'))
  // Tab Transaksi yang ditekan lagi membuka daftarnya tanpa filter. Dijalankan hanya saat halamannya dibuka,
  // bukan tiap huruf. Perubahan dari halaman ini sendiri selalu REPLACE.
  const { key } = useLocation()
  const isFromOutside = useNavigationType() !== 'REPLACE'
  useEffect(() => {
    if (isFromOutside) setText(params.get('cari') ?? '')
  }, [key])
  const set = (name: string, value: string) => {
    setVisibleCount(PAGE_SIZE)
    setParams(
      (current) => {
        if (value) current.set(name, value)
        else current.delete(name)
        return current
      },
      { replace: true },
    )
  }

  const found = filterTransactions(transactions, categories, {
    text,
    category: get('kategori'),
    accountId: get('akun'),
    month: get('bulan'),
  })
  const months = [...new Set(transactions.map(({ date }) => date.slice(0, 7)))].sort().reverse()
  const isFiltered = params.size > 0

  return (
    <Page
      title="Transaksi"
      panel={
        <>
      <input
        type="search"
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          set('cari', event.target.value)
        }}
        aria-label="Cari transaksi"
        placeholder="Cari catatan atau kategori"
        className="min-h-12 w-full appearance-none rounded-group bg-surface px-4 text-ink placeholder:text-ink-secondary"
      />
      <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2">
        <FilterSelect label="Kategori" value={get('kategori')} onChange={(event) => set('kategori', event.target.value)}>
          <option value="">Kategori</option>
          {categories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
          <option value={uncategorized('expense')}>Pengeluaran tanpa kategori</option>
          <option value={uncategorized('income')}>Pemasukan tanpa kategori</option>
          <option value={TRANSFERS}>Transfer</option>
        </FilterSelect>
        <FilterSelect label="Akun" value={get('akun')} onChange={(event) => set('akun', event.target.value)}>
          <option value="">Akun</option>
          {accounts.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Bulan" value={get('bulan')} onChange={(event) => set('bulan', event.target.value)}>
          <option value="">Bulan</option>
          {months.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
        </FilterSelect>
      </div>
        </>
      }
    >
      {isFiltered && (
        <div className="-my-4 flex items-center justify-between gap-4">
          <p role="status" className="text-ink-secondary">
            {`${found.length} transaksi`}
          </p>
          <button
            type="button"
            onClick={() => {
              setText('')
              setParams({}, { replace: true })
            }}
            className="min-h-touch font-semibold text-accent hover:opacity-80"
          >
            Hapus filter
          </button>
        </div>
      )}

      {/* key: baris hanya menutup dengan animasi saat dihapus, bukan saat filter berganti. */}
      <div key={params.toString()} className="flex flex-col gap-6 empty:hidden">
        {groupByDate(found.slice(0, visibleCount)).map((items) => {
          const { date } = items[0]!
          const title = formatDay(date, today)
          return (
            <Group key={date} isTitleBeside title={date > today ? `${title} · belum dihitung` : title}>
              <TransactionRows transactions={items} onSelect={edit} />
            </Group>
          )
        })}
      </div>

      {found.length === 0 && (
        <p className="rounded-group bg-surface p-4 text-ink-secondary">
          {isFiltered
            ? 'Tidak ada transaksi yang cocok. Coba kata lain atau hapus filternya.'
            : 'Belum ada transaksi. Tekan Catat, lalu ketik misalnya “kopi 25rb”.'}
        </p>
      )}
      {found.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          className="min-h-13 w-full rounded-group bg-surface px-4 font-semibold text-accent hover:bg-surface/60 active:bg-separator"
        >
          Tampilkan lebih banyak
        </button>
      )}
      {sheet}
    </Page>
  )
}

function FilterSelect({ label, ...props }: { label: string } & ComponentProps<'select'>) {
  return (
    <div className="flex min-w-0 items-center rounded-group bg-surface pr-3 text-ink -outline-offset-2 outline-accent has-focus-visible:outline-2">
      <select
        aria-label={`Filter ${label.toLowerCase()}`}
        className={`min-h-touch min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent pr-3 pl-3 text-caption outline-none ${props.value ? 'font-bold' : 'font-medium'}`}
        {...props}
      />
      <Chevron />
    </div>
  )
}
