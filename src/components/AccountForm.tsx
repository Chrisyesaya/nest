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
import { undo } from './Toast'
import { useSaving } from './useSaving'

/** Tanpa account: menambah akun baru. */
export function AccountForm({ account, onDone }: { account?: Account; onDone: () => void }) {
  const { accounts, transactions, today, loadLatest, saveAccount, deleteAccount } = useStore()
  const { isSaving, error, run } = useSaving(onDone)
  const [edited] = useState<Account>(() => account ?? { id: crypto.randomUUID(), name: '', openingBalance: 0 })
  const [name, setName] = useState(edited.name)
  const [typedBalance, setTypedBalance] = useState<{ amount: AmountInput } | null>(null)
  const [showErrors, setShowErrors] = useState(false)

  // Selama saldonya tidak diketik, yang dipakai selalu yang terbaru. Mengganti nama saja tidak boleh mengubahnya.
  const current = accounts.find(({ id }) => id === edited.id) ?? edited
  const currentBalance = account ? accountBalance(current, transactions, today) : null
  const balance = typedBalance ? typedBalance.amount : currentBalance

  const isTaken = accounts.some(({ id, name: other }) => id !== edited.id && sameName(other, name))
  const nameError = name.trim() === '' ? 'Isi nama akunnya.' : isTaken ? 'Nama akun ini sudah ada.' : undefined
  const balanceError = balance === undefined ? 'Tulis saldonya, misalnya 250rb.' : undefined

  function save(event: FormEvent) {
    event.preventDefault()
    if (nameError || balance === undefined) {
      setShowErrors(true)
      return
    }
    void run(() => saveMatched(name.trim(), balance ?? 0), {
      message: `${name.trim()} ${account ? 'diubah' : 'ditambahkan'}`,
      action: undo(() => (account ? saveAccount(account) : deleteAccount(edited.id))),
    })
  }

  /**
   * Dihitung dari data terbaru, bukan dari yang ada di layar. Kalau ada transaksi dari perangkat lain
   * yang belum terlihat, saldo yang diketik sudah termasuk transaksi itu.
   */
  async function saveMatched(name: string, balance: number) {
    if (!account) return saveAccount({ ...edited, name, openingBalance: balance })
    const latest = await loadLatest()
    const renamed = { ...(latest.accounts.find(({ id }) => id === edited.id) ?? edited), name }
    return saveAccount(typedBalance ? withBalance(renamed, balance, latest.transactions, today) : renamed)
  }

  function remove() {
    void run(() => deleteAccount(edited.id), {
      message: `${edited.name} dihapus`,
      action: undo(() => saveAccount(edited)),
    })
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
          onAmountChange={(amount) => setTypedBalance({ amount })}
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
