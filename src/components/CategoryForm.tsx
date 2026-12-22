import { type FormEvent, useState } from 'react'
import type { AmountInput } from '../finance/rupiah'
import type { Category } from '../finance/types'
import { useStore } from '../store'
import { Button } from './Button'
import { DeleteButton } from './DeleteButton'
import { AmountField, TextField } from './fields'
import { SaveError } from './SaveError'
import { useToast } from './Toast'
import { useSaving } from './useSaving'

const newCategory = (): Category => ({
  id: crypto.randomUUID(),
  name: '',
  type: 'expense',
  monthlyLimit: null,
  isFixed: false,
  keywords: [],
})

/** Nama, batas per bulan, dan penanda tagihan tetap. Tanpa category: menambah kategori baru. */
export function CategoryForm({ category, onDone }: { category?: Category; onDone: () => void }) {
  const { categories, transactions, saveCategory, deleteCategory } = useStore()
  const showToast = useToast()
  const { isSaving, error, run } = useSaving()
  const [edited] = useState(() => category ?? newCategory())
  const [name, setName] = useState(edited.name)
  const [limit, setLimit] = useState<AmountInput>(edited.monthlyLimit)
  const [isFixed, setIsFixed] = useState(edited.isFixed)
  const [showErrors, setShowErrors] = useState(false)

  const isTaken = categories.some(
    (other) => other.id !== edited.id && other.name.toLowerCase() === name.trim().toLowerCase(),
  )
  const nameError = name.trim() === '' ? 'Isi nama kategorinya.' : isTaken ? 'Nama ini sudah dipakai.' : undefined
  const usedCount = transactions.filter(({ categoryId }) => categoryId === edited.id).length

  async function save(event: FormEvent) {
    event.preventDefault()
    if (nameError || limit === undefined) {
      setShowErrors(true)
      return
    }
    const saved = { ...edited, name: name.trim(), monthlyLimit: limit, isFixed }
    if (!(await run(() => saveCategory(saved)))) return
    showToast({
      message: `${saved.name} ${category ? 'diubah' : 'ditambahkan'}`,
      onUndo: () => (category ? saveCategory(category) : deleteCategory(saved.id)),
    })
    onDone()
  }

  async function remove() {
    if (!(await run(() => deleteCategory(edited.id)))) return
    showToast({
      message: `${edited.name} dihapus`,
      onUndo: usedCount === 0 ? () => saveCategory(edited) : undefined,
    })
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
          placeholder="Misalnya Kucing"
          maxLength={60}
          autoComplete="off"
        />
        <AmountField
          label="Batas per bulan"
          amount={limit}
          onAmountChange={setLimit}
          error={showErrors && limit === undefined ? 'Isi nominal, atau kosongkan kalau tanpa batas.' : undefined}
          placeholder="Tanpa batas"
        />
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 px-4">
          <span className="text-ink-secondary">Tagihan tetap</span>
          <input
            type="checkbox"
            checked={isFixed}
            onChange={(event) => setIsFixed(event.target.checked)}
            className="size-6 cursor-pointer accent-accent"
          />
        </label>
      </div>
      <p className="px-4 text-caption text-pretty text-ink-secondary">
        Batas baru berlaku sejak gajian terakhir. Tagihan tetap seperti kos tidak memotong jatah harian, kecuali
        kelebihannya.
      </p>
      <SaveError message={error} />
      <Button type="submit" isBusy={isSaving}>
        {isSaving ? 'Menyimpan…' : 'Simpan'}
      </Button>
      {category && (
        <DeleteButton
          label="Hapus kategori"
          consequence={
            usedCount > 0
              ? `${usedCount} transaksi di kategori ini akan menjadi tanpa kategori. Ini tidak bisa diurungkan.`
              : undefined
          }
          isBusy={isSaving}
          onDelete={remove}
        />
      )}
    </form>
  )
}
