import { expect, test } from 'vitest'
import { checkDraft, type Draft } from './draft'
import { category } from './fixtures'

const categories = [category({ id: 'makan' }), category({ id: 'gaji', type: 'income' })]
const draft: Draft = {
  type: 'expense',
  amount: 25_000,
  date: '2026-12-22',
  note: ' Kopi ',
  accountId: 'gopay',
  toAccountId: null,
  categoryId: 'makan',
}

test('isian lengkap menjadi transaksi', () => {
  expect(checkDraft(draft, categories)).toEqual({ ok: true, fields: { ...draft, note: 'Kopi' } })
})

test.each([
  [{ amount: null }, 'amount'],
  [{ amount: 0 }, 'amount'],
  [{ amount: -5_000 }, 'amount'],
  [{ amount: 1.5 }, 'amount'],
  [{ accountId: null }, 'accountId'],
  [{ date: null }, 'date'],
  [{ date: '' }, 'date'],
  [{ date: '2026-02-29' }, 'date'],
  [{ date: '2026-13-01' }, 'date'],
  [{ type: 'transfer' as const }, 'toAccountId'],
  [{ type: 'transfer' as const, toAccountId: 'gopay' }, 'toAccountId'],
])('%j ditolak', (change, field) => {
  const result = checkDraft({ ...draft, ...change }, categories)
  expect(result.ok ? [] : Object.keys(result.errors)).toEqual([field])
})

test('kategori yang tidak sejenis dan akun tujuan sisa isian lama tidak ikut tersimpan', () => {
  expect(checkDraft({ ...draft, type: 'income', toAccountId: 'bca' }, categories)).toMatchObject({
    ok: true,
    fields: { categoryId: null, toAccountId: null },
  })
  expect(checkDraft({ ...draft, type: 'transfer', toAccountId: 'bca' }, categories)).toMatchObject({
    ok: true,
    fields: { categoryId: null, toAccountId: 'bca' },
  })
})
