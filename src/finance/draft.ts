import { isValidDate } from './date'
import { isValidAmount } from './rupiah'
import type { Category, Transaction } from './types'

/** Isi formulir yang belum tentu lengkap. null berarti pengguna perlu mengisinya. */
export type Draft = Pick<Transaction, 'type' | 'note' | 'toAccountId' | 'categoryId'> & {
  amount: number | null
  date: string | null
  accountId: string | null
}

export type DraftErrors = Partial<Record<'amount' | 'accountId' | 'toAccountId' | 'date', string>>

type Result =
  | { ok: true; fields: Omit<Transaction, 'id' | 'createdAt'> }
  | { ok: false; errors: DraftErrors }

/** Satu-satunya jalan dari formulir ke transaksi, dipakai saat mencatat dan mengubah. */
export function checkDraft(draft: Draft, categories: Category[]): Result {
  const { type, amount, date, accountId } = draft
  const toAccountId = type === 'transfer' ? draft.toAccountId : null
  const errors: DraftErrors = {}

  if (amount === null || !isValidAmount(amount)) errors.amount = 'Isi nominalnya, misalnya 25000.'
  if (accountId === null) errors.accountId = 'Pilih akunnya.'
  if (type === 'transfer' && toAccountId === null) errors.toAccountId = 'Pilih akun tujuannya.'
  if (toAccountId !== null && toAccountId === accountId) {
    errors.toAccountId = 'Akun tujuan harus berbeda dari akun asal.'
  }
  if (date === null || !isValidDate(date)) errors.date = 'Pilih tanggalnya.'

  if (Object.keys(errors).length > 0 || amount === null || accountId === null || date === null) {
    return { ok: false, errors }
  }
  return {
    ok: true,
    fields: {
      type,
      amount,
      date,
      note: draft.note.trim(),
      accountId,
      toAccountId,
      categoryId: matchingCategory(draft, categories),
    },
  }
}

/** Kategori harus sejenis dengan transaksinya. Transfer tidak punya kategori. */
export function matchingCategory(
  draft: Pick<Draft, 'type' | 'categoryId'>,
  categories: Category[],
): string | null {
  const category = categories.find(({ id }) => id === draft.categoryId)
  return category?.type === draft.type ? category.id : null
}
