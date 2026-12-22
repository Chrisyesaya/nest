import { type FormEvent, useState } from 'react'
import { accountBalance, withBalance } from '../finance/balance'
import { isAccountUsed } from '../finance/changes'
import { type AmountInput, parseBalance } from '../finance/rupiah'
import type { Account } from '../finance/types'
import { useStore } from '../store'
import { Button } from './Button'
import { DeleteButton } from './DeleteButton'
import { AmountField, TextField } from './fields'
import { SaveError } from './SaveError'
import { useToast } from './Toast'
import { useSaving } from './useSaving'

/** Tanpa account: menambah akun baru. */
export function AccountForm({ account, onDone }: { account?: Account; onDone: () => void }) {
  const { accounts, transactions, today, saveAccount, deleteAccount } = useStore()
  const showToast = useToast()
  const { isSaving, error, run } = useSaving()
  const [edited] = useState<Account>(() => account ?? { id: crypto.randomUUID(), name: '', openingBalance: 0 })
  const [name, setName] = useState(edited.name)
  const [balance, setBalance] = useState<AmountInput>(() =>
    account ? accountBalance(account, transactions, today) : null,
  )
  const [showErrors, setShowErrors] = useState(false)

  const isTaken = accounts.some(({ id, name: other }) => id !== edited.id && sameName(other, name))
  const nameError = name.trim() === '' ? 'Isi nama akunnya.' : isTaken ? 'Nama akun ini sudah ada.' : undefined
  const balanceError = balance === undefined ? 'Tulis saldonya, misalnya 250rb.' : undefined

  async function save(event: FormEvent) {
    event.preventDefault()
    if (nameError || balance === undefined) {
      setShowErrors(true)
      return
    }
    const saved = withBalance({ ...edited, name: name.trim() }, balance ?? 0, transactions, today)
    if (!(await run(() => saveAccount(saved)))) return
    showToast({
      message: `${saved.name} ${account ? 'diubah' : 'ditambahkan'}`,
      onUndo: () => (account ? saveAccount(account) : deleteAccount(saved.id)),
    })
    onDone()
  }

  async function remove() {
    if (!(await run(() => deleteAccount(edited.id)))) return
    showToast({ message: `${edited.name} dihapus`, onUndo: () => saveAccount(edited) })
    onDone()
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <div className="divide-y divide-separator rounded-group bg-surface">
        <TextField
          label="Nama"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={showErrors ? nameError : undefined}
          placeholder="Misalnya BCA"
          maxLength={60}
          autoComplete="off"
        />
        <AmountField
          label="Saldo sekarang"
          amount={balance}
          onAmountChange={setBalance}
          parse={parseBalance}
          error={showErrors ? balanceError : undefined}
          placeholder="Rp0"
        />
      </div>
      {account && (
        <p className="px-4 text-caption text-pretty text-ink-secondary">
          Kalau saldonya beda dengan yang asli, tulis yang asli di sini. Transaksi yang sudah dicatat tidak berubah.
        </p>
      )}
      <SaveError message={error} />
      <Button type="submit" isBusy={isSaving}>
        {isSaving ? 'Menyimpan…' : 'Simpan'}
      </Button>
      {account &&
        (isAccountUsed(transactions, account.id) ? (
          <p className="px-4 text-caption text-pretty text-ink-secondary">
            Akun ini belum bisa dihapus karena masih punya transaksi.
          </p>
        ) : (
          <DeleteButton label="Hapus akun" isBusy={isSaving} onDelete={remove} />
        ))}
    </form>
  )
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
