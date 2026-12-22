import { type FormEvent, useState } from 'react'
import type { Category } from '../finance/types'
import { useStore } from '../store'
import { Button } from './Button'
import { AmountField } from './fields'
import { SaveError } from './SaveError'
import { useToast } from './Toast'
import { useSaving } from './useSaving'

/** Batas bulanan dan penanda tagihan tetap untuk satu kategori. */
export function CategoryForm({ category, onDone }: { category: Category; onDone: () => void }) {
  const { saveCategory } = useStore()
  const showToast = useToast()
  const { isSaving, error, run } = useSaving()
  const [limit, setLimit] = useState(category.monthlyLimit)
  const [isUnreadable, setIsUnreadable] = useState(false)
  const [isFixed, setIsFixed] = useState(category.isFixed)
  const [showError, setShowError] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    if (isUnreadable) {
      setShowError(true)
      return
    }
    if (!(await run(() => saveCategory({ ...category, monthlyLimit: limit, isFixed })))) return
    showToast({ message: `${category.name} diubah`, onUndo: () => saveCategory(category) })
    onDone()
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <div className="divide-y divide-separator rounded-group bg-surface">
        <AmountField
          label="Batas per bulan"
          amount={limit}
          onAmountChange={(amount, text) => {
            setLimit(amount)
            setIsUnreadable(amount === null && text.trim() !== '')
          }}
          error={showError && isUnreadable ? 'Isi nominal, atau kosongkan kalau tanpa batas.' : undefined}
          placeholder="Tanpa batas"
        />
        <label className="flex min-h-touch cursor-pointer items-center justify-between gap-4 px-4">
          <span className="text-ink-secondary">Tagihan tetap</span>
          <input
            type="checkbox"
            checked={isFixed}
            onChange={(event) => setIsFixed(event.target.checked)}
            className="size-6 cursor-pointer accent-accent"
          />
        </label>
      </div>
      <p className="px-4 text-caption text-ink-secondary">
        Batas baru berlaku sejak gajian terakhir. Tagihan tetap seperti kos tidak memotong jatah
        harian, kecuali kelebihannya.
      </p>
      <SaveError message={error} />
      <Button type="submit" isBusy={isSaving}>
        {isSaving ? 'Menyimpan…' : 'Simpan'}
      </Button>
    </form>
  )
}
