import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { AmountField, SelectField } from '../components/fields'
import { FormSection } from '../components/FormSection'
import { Page } from '../components/Page'
import { SaveError } from '../components/SaveError'
import { useSaving } from '../components/useSaving'
import { dailyAllowance } from '../finance/allowance'
import { countDays, payPeriod } from '../finance/date'
import { formatShortDate } from '../format'
import { defaultCategories } from '../finance/defaultCategories'
import { checkFirstData, type FirstDraft, isAfterPayday } from '../finance/firstData'
import { type AmountInput, formatRupiah, parseBalance } from '../finance/rupiah'
import type { LocalDate, NestData } from '../finance/types'

const EXAMPLES = ['Tunai', 'Bank, misalnya BCA', 'E-wallet, misalnya GoPay']

const newAccount = (name = '') => ({ id: crypto.randomUUID(), name, balance: null })

/** Isian pertama: satu formulir, lalu langsung bisa dipakai. */
export function StartPage({
  today,
  note,
  leave,
  onStart,
}: {
  today: LocalDate
  /** Di bawah tombolnya: datanya milik siapa atau disimpan di mana. */
  note: string
  leave: { label: string; run: () => void }
  onStart: (data: NestData) => Promise<void>
}) {
  // Id dibuat sekali di sini, jadi mengirim ulang tidak membuat akun atau kategori ganda.
  const [categories] = useState(() => defaultCategories.map((category) => ({ ...category, id: crypto.randomUUID() })))
  const [draft, setDraft] = useState<FirstDraft>(() => ({
    accounts: [newAccount('Tunai'), newAccount(), newAccount()],
    payday: null,
    limits: {},
    spent: null,
    spentId: crypto.randomUUID(),
  }))
  const [attempts, setAttempts] = useState(0)
  const { isSaving, error, run } = useSaving(() => {})
  const formRef = useRef<HTMLFormElement>(null)

  const result = checkFirstData(draft, categories, new Date(), today)
  const errors = attempts > 0 && !result.ok ? result.errors : {}

  // Pengguna baru, atau yang baru menghapus semua datanya, mulai lagi dari Hari ini.
  const navigate = useNavigate()
  useEffect(() => void navigate('/', { replace: true }), [navigate])

  useEffect(() => {
    if (attempts > 0) formRef.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
  }, [attempts])

  const setAccount = (id: string, change: { name?: string; balance?: AmountInput }) =>
    setDraft((current) => ({
      ...current,
      accounts: current.accounts.map((account) => (account.id === id ? { ...account, ...change } : account)),
    }))

  function save(event: FormEvent) {
    event.preventDefault()
    if (result.ok) void run(() => onStart(result.data))
    else setAttempts((count) => count + 1)
  }

  const limitFields = (isFixed: boolean, placeholder: string) =>
    categories
      .filter((category) => category.type === 'expense' && category.isFixed === isFixed)
      .map(({ id, name }) => (
        <AmountField
          key={id}
          label={name}
          amount={id in draft.limits ? draft.limits[id] : null}
          onAmountChange={(amount) =>
            setDraft((current) => ({ ...current, limits: { ...current.limits, [id]: amount } }))
          }
          error={errors[id]}
          placeholder={placeholder}
        />
      ))

  return (
    <main>
      <Page
        title="Mulai"
        isNarrow
        panel={<p className="text-lead text-pretty">Isi sekali, lalu Nest menghitung berapa yang aman dipakai tiap hari.</p>}
      >
        <form ref={formRef} onSubmit={save} noValidate className="flex flex-col gap-8 pb-12">
          <FormSection title="Uangmu ada di mana?" hint="Isi saldo saat ini. Baris yang kosong dilewati.">
            {draft.accounts.map(({ id, name, balance }, index) => (
              <AmountField
                key={id}
                label={
                  <input
                    value={name}
                    onChange={(event) => setAccount(id, { name: event.target.value })}
                    aria-label={`Nama akun ${index + 1}`}
                    placeholder={EXAMPLES[index] ?? 'Nama akun'}
                    maxLength={60}
                    autoComplete="off"
                    className="min-h-12 w-3/5 min-w-0 bg-transparent font-medium outline-none placeholder:font-normal placeholder:text-ink-secondary"
                  />
                }
                aria-label={`Saldo ${name.trim() || `akun ${index + 1}`}`}
                amount={balance}
                onAmountChange={(amount) => setAccount(id, { balance: amount })}
                parse={parseBalance}
                error={errors[id]}
                placeholder="Rp0"
              />
            ))}
            <button
              type="button"
              onClick={() => setDraft((current) => ({ ...current, accounts: [...current.accounts, newAccount()] }))}
              className="min-h-12 w-full rounded-b-group px-4 text-left font-semibold text-accent -outline-offset-2 hover:bg-canvas/60 active:bg-canvas"
            >
              Tambah akun
            </button>
          </FormSection>

          <FormSection title="Kapan gajian?" hint="Jatah dihitung dari gajian ke gajian. Di bulan yang lebih pendek, dipakai hari terakhirnya.">
            <SelectField
              label="Tiap tanggal"
              value={draft.payday ?? ''}
              onChange={(event) => setDraft((current) => ({ ...current, payday: Number(event.target.value) }))}
              error={errors.payday}
            >
              <option value="" disabled>
                Pilih
              </option>
              {Array.from({ length: 31 }, (_, index) => (
                <option key={index} value={index + 1}>
                  {index + 1}
                </option>
              ))}
            </SelectField>
          </FormSection>

          <FormSection title="Batas belanja per bulan" hint="Ini yang dibagi menjadi jatah harian. Kira-kira saja dulu, bisa diubah kapan pun.">
            {limitFields(false, 'Tanpa batas')}
          </FormSection>

          <FormSection title="Tagihan tetap per bulan" hint="Dipisahkan, jadi tidak memotong jatah harian. Kosongkan kalau tidak ada.">
            {limitFields(true, 'Tidak ada')}
          </FormSection>

          {draft.payday !== null && isAfterPayday(today, draft.payday) && (
            <FormSection
              title="Sejak gajian terakhir"
              hint="Kira-kira saja, di luar tagihan tetap. Kalau dikosongkan, jatah sampai gajian berikutnya bisa terlalu besar."
            >
              <AmountField
                label={`Terpakai sejak ${formatShortDate(payPeriod(today, draft.payday).start)}`}
                amount={draft.spent}
                onAmountChange={(spent) => setDraft((current) => ({ ...current, spent }))}
                error={errors.spent}
                placeholder="Rp0"
              />
            </FormSection>
          )}

          {result.ok && <FirstAllowance data={result.data} today={today} />}

          <div className="flex flex-col gap-4">
            <SaveError message={error} />
            <Button type="submit" isBusy={isSaving}>
              {isSaving ? 'Menyimpan…' : 'Mulai pakai Nest'}
            </Button>
            <p className="text-center text-caption break-words text-ink-secondary">
              <span>{note}</span>{' '}
              <button type="button" onClick={leave.run} className="min-h-touch font-semibold text-accent">
                {leave.label}
              </button>
            </p>
          </div>
        </form>
      </Page>
    </main>
  )
}

function FirstAllowance({ data, today }: { data: NestData; today: LocalDate }) {
  const allowance = dailyAllowance(data.categories, data.transactions, today, data.payday)
  if (allowance.status === 'no-budget') return null
  const days = countDays({ start: today, end: payPeriod(today, data.payday).end })
  return (
    <FormSection title="Hasilnya">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-3">
        <span>
          {allowance.status === 'available' ? `Jatah per hari, ${days} hari sampai gajian` : 'Anggaran sudah lewat'}
        </span>
        <span className="font-bold tabular-nums">
          {formatRupiah(allowance.status === 'available' ? allowance.amount : allowance.overspent)}
        </span>
      </p>
    </FormSection>
  )
}
