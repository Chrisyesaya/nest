import { type FormEvent, useEffect, useRef, useState } from 'react'
import { checkDraft, type Draft, matchingCategory } from '../finance/draft'
import { parseQuickEntry } from '../finance/quickEntry'
import { formatRupiah } from '../finance/rupiah'
import type { Transaction } from '../finance/types'
import { transactionTitle } from '../format'
import { useStore } from '../store'
import { Button } from './Button'
import { AmountField, SelectField, TextField } from './fields'
import { useToast } from './Toast'
import { SaveError } from './SaveError'
import { useSaving } from './useSaving'

/** Sama dengan batas di database. */
const NOTE_LENGTH = 200

const TYPES = [
  ['expense', 'Pengeluaran'],
  ['income', 'Pemasukan'],
  ['transfer', 'Transfer'],
] as const

/** Tanpa transaction: mencatat lewat satu kalimat. Dengan transaction: mengubah yang sudah ada. */
export function TransactionForm({
  transaction,
  onDone,
}: {
  transaction?: Transaction
  onDone: () => void
}) {
  const store = useStore()
  const { accounts, categories, transactions, today } = store
  const showToast = useToast()
  const { isSaving, error, run } = useSaving()

  // Dibuat sekali saat formulir dibuka, jadi menekan Simpan dua kali tetap satu transaksi.
  const [id] = useState(() => transaction?.id ?? crypto.randomUUID())
  const [text, setText] = useState('')
  const [corrections, setCorrections] = useState<Partial<Draft>>({})
  const [attempts, setAttempts] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)
  const sentenceRef = useRef<HTMLInputElement>(null)

  const draft: Draft = {
    ...(transaction ?? parseQuickEntry(text, { accounts, categories, history: transactions, today })),
    ...corrections,
  }
  const correct = (change: Partial<Draft>) => setCorrections((current) => ({ ...current, ...change }))

  const result = checkDraft(draft, categories)
  const errors = attempts > 0 && !result.ok ? result.errors : {}

  useEffect(() => sentenceRef.current?.focus(), [])
  useEffect(() => {
    if (attempts > 0) formRef.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()
  }, [attempts])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!result.ok) {
      setAttempts((count) => count + 1)
      return
    }
    const saved: Transaction = {
      ...result.fields,
      id,
      createdAt: transaction?.createdAt ?? new Date().toISOString(),
    }
    if (!(await run(() => store.saveTransaction(saved)))) return
    showToast({
      message: `${transactionTitle(saved)} ${formatRupiah(saved.amount)} ${transaction ? 'diubah' : 'dicatat'}`,
      onUndo: () =>
        transaction ? store.saveTransaction(transaction) : store.deleteTransaction(saved.id),
    })
    onDone()
  }

  async function remove(removed: Transaction) {
    if (!(await run(() => store.deleteTransaction(removed.id)))) return
    showToast({
      message: `${transactionTitle(removed)} ${formatRupiah(removed.amount)} dihapus`,
      onUndo: () => store.saveTransaction(removed),
    })
    onDone()
  }

  const accountOptions = (
    <>
      <option value="" disabled>
        Pilih akun
      </option>
      {accounts.map((account) => (
        <option key={account.id} value={account.id}>
          {account.name}
        </option>
      ))}
    </>
  )

  return (
    <form ref={formRef} onSubmit={save} noValidate className="flex flex-col gap-4">
      {!transaction && (
        <input
          ref={sentenceRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="Ketik transaksi dalam satu kalimat"
          placeholder="kopi 25rb gopay"
          autoComplete="off"
          autoCapitalize="none"
          enterKeyHint="done"
          maxLength={NOTE_LENGTH}
          className="min-h-16 w-full rounded-group border-2 border-accent bg-surface px-4 text-lead font-semibold outline-none placeholder:font-normal placeholder:text-ink-secondary"
        />
      )}

      <fieldset className="flex min-w-0 flex-wrap rounded-group bg-separator p-1">
        <legend className="sr-only">Jenis transaksi</legend>
        {TYPES.map(([type, label]) => (
          <label
            key={type}
            className="flex min-h-touch grow basis-24 cursor-pointer items-center justify-center rounded-inner text-caption outline-accent has-checked:bg-surface has-checked:font-semibold has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="type"
              className="sr-only"
              checked={draft.type === type}
              onChange={() => correct({ type })}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div className="divide-y divide-separator rounded-group bg-surface">
        <AmountField
          label="Nominal"
          amount={draft.amount}
          onAmountChange={(amount) => correct({ amount: amount ?? null })}
          error={errors.amount}
          placeholder="Rp0"
        />
        {draft.type !== 'transfer' && (
          <SelectField
            label="Kategori"
            value={matchingCategory(draft, categories) ?? ''}
            onChange={(event) => correct({ categoryId: event.target.value || null })}
          >
            <option value="">Tanpa kategori</option>
            {categories
              .filter(({ type }) => type === draft.type)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </SelectField>
        )}
        <SelectField
          label={draft.type === 'transfer' ? 'Dari' : 'Akun'}
          value={draft.accountId ?? ''}
          onChange={(event) => correct({ accountId: event.target.value })}
          error={errors.accountId}
        >
          {accountOptions}
        </SelectField>
        {draft.type === 'transfer' && (
          <SelectField
            label="Ke"
            value={draft.toAccountId ?? ''}
            onChange={(event) => correct({ toAccountId: event.target.value })}
            error={errors.toAccountId}
          >
            {accountOptions}
          </SelectField>
        )}
        <TextField
          label="Tanggal"
          type="date"
          value={draft.date ?? ''}
          onChange={(event) => correct({ date: event.target.value || null })}
          error={errors.date}
        />
        <TextField
          label="Catatan"
          value={draft.note}
          onChange={(event) => correct({ note: event.target.value })}
          autoComplete="off"
          placeholder="Opsional"
          maxLength={NOTE_LENGTH}
        />
      </div>

      <SaveError message={error} />
      <Button type="submit" isBusy={isSaving}>
        {isSaving ? 'Menyimpan…' : 'Simpan'}
      </Button>
      {transaction && (
        <Button variant="danger" isBusy={isSaving} onClick={() => remove(transaction)}>
          Hapus transaksi
        </Button>
      )}
    </form>
  )
}
