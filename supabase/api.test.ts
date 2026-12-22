import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import type { FirstData } from '../src/finance/firstData'
import type { Transaction } from '../src/finance/types'
import { deleteEverything, loadData, save, startUsingNest } from '../src/server/api'

/**
 * Mencoba mengakses data orang lain lewat API project Supabase sungguhan, dengan kode yang sama seperti
 * di aplikasi. Dilewati selama .env.test.local belum diisi, lihat .env.example.
 *
 * Semua data milik kedua pengguna tes dihapus, jadi pakai project khusus pengujian.
 */
const { NEST_TEST_URL, NEST_TEST_KEY, NEST_TEST_PASSWORD, NEST_TEST_EMAIL_A, NEST_TEST_EMAIL_B } = loadEnv(
  'test',
  process.cwd(),
  'NEST_TEST_',
)
const isProduction = NEST_TEST_URL === loadEnv('production', process.cwd()).VITE_SUPABASE_URL

const current = vi.hoisted(() => ({ client: undefined as unknown as SupabaseClient }))
vi.mock('../src/server/supabase', () => ({
  get supabase() {
    return current.client
  },
}))

const id = (owner: 'a' | 'b', number: number) => `${owner}0000000-0000-4000-8000-${String(number).padStart(12, '0')}`

const firstData = (owner: 'a' | 'b'): FirstData => ({
  payday: 25,
  accounts: [
    { id: id(owner, 1), name: 'Tunai', openingBalance: 0 },
    { id: id(owner, 2), name: 'BCA', openingBalance: Number.MAX_SAFE_INTEGER },
  ],
  categories: [
    { id: id(owner, 3), name: 'Makan', type: 'expense', monthlyLimit: 1_500_000, isFixed: false, keywords: ['es "teh"'] },
    { id: id(owner, 4), name: 'Gaji', type: 'income', monthlyLimit: null, isFixed: false, keywords: [] },
  ],
})

const coffee = (owner: 'a' | 'b', changes: Partial<Transaction> = {}): Transaction => ({
  id: id(owner, 100),
  type: 'expense',
  amount: 25_000,
  date: '2026-12-22',
  note: 'Kopi, "susu"',
  accountId: id(owner, 2),
  toAccountId: null,
  categoryId: id(owner, 3),
  createdAt: '2026-12-22T03:00:00.123Z',
  ...changes,
})

const load = () => loadData(new AbortController().signal)
const TABLES = ['settings', 'accounts', 'categories', 'transactions']

describe.skipIf(!NEST_TEST_URL || isProduction)('lewat API Supabase', () => {
  let a: SupabaseClient
  let b: SupabaseClient
  const guest = NEST_TEST_URL ? createClient(NEST_TEST_URL, NEST_TEST_KEY!) : undefined!

  const signIn = async (email: string) => {
    const client = createClient(NEST_TEST_URL!, NEST_TEST_KEY!, { auth: { storageKey: email } })
    const { error } = await client.auth.signInWithPassword({ email, password: NEST_TEST_PASSWORD! })
    if (error) throw error
    return client
  }

  beforeAll(async () => {
    a = await signIn(NEST_TEST_EMAIL_A!)
    b = await signIn(NEST_TEST_EMAIL_B!)
    for (const [client, owner] of [[a, 'a'], [b, 'b']] as const) {
      current.client = client
      await deleteEverything()
      expect(await load()).toBeNull()
      await startUsingNest(firstData(owner))
    }
    current.client = a
    await save.saveTransaction(coffee('a'))
  }, 60_000)

  test('data tersimpan utuh, dan kirim ulang tidak menggandakan', async () => {
    current.client = a
    await startUsingNest(firstData('a'))
    await save.saveTransaction(coffee('a'))
    expect(await load()).toEqual({ ...firstData('a'), transactions: [coffee('a')] })
  })

  test('akun yang masih dipakai tidak bisa dihapus', async () => {
    current.client = a
    await expect(save.deleteAccount(id('a', 2))).rejects.toThrow('Akun ini masih dipakai transaksi.')
  })

  test('transaksi lebih banyak dari batas baris server dimuat semua', async () => {
    const rows = Array.from({ length: 1_500 }, (_, index) => ({
      id: id('b', 1_000 + index),
      type: 'expense',
      amount: 1,
      date: '2026-12-01',
      account_id: id('b', 1),
    }))
    expect((await b.from('transactions').insert(rows)).error).toBeNull()
    current.client = b
    expect((await load())!.transactions).toHaveLength(1_500)
  })

  test('milik orang lain tidak bisa dibaca, diubah, atau dihapus', async () => {
    const owner = (await a.auth.getUser()).data.user!.id
    for (const table of TABLES) {
      expect((await b.from(table).select().eq('user_id', owner)).data, table).toEqual([])
      expect((await b.from(table).delete().eq('user_id', owner).select()).data, table).toEqual([])
    }
    const changed = await b.from('transactions').update({ amount: 1 }).eq('id', id('a', 100)).select()
    expect(changed.data).toEqual([])
    current.client = a
    expect((await load())!.transactions).toEqual([coffee('a')])
  })

  test('tidak bisa menyimpan atas nama orang lain', async () => {
    const owner = (await a.auth.getUser()).data.user!.id
    const added = await b.from('accounts').insert({ name: 'Titipan', opening_balance: 0, user_id: owner })
    const moved = await b.from('accounts').update({ user_id: owner }).eq('id', id('b', 1))
    expect([added.error?.code, moved.error?.code]).toEqual(['42501', '42501'])
  })

  test('transaksi tidak bisa memakai id, akun, atau kategori orang lain', async () => {
    current.client = b
    for (const changes of [
      { id: id('a', 100) },
      { accountId: id('a', 2) },
      { type: 'transfer', categoryId: null, toAccountId: id('a', 1) },
      { type: 'income', categoryId: id('a', 4) },
    ] satisfies Partial<Transaction>[]) {
      await expect(save.saveTransaction(coffee('b', changes)), JSON.stringify(changes)).rejects.toThrow()
    }
  })

  test('tanpa masuk tidak bisa membuka tabel dan fungsi', async () => {
    for (const table of TABLES) expect((await guest.from(table).select()).error?.code, table).toBe('42501')
    expect((await guest.rpc('delete_my_data')).error?.code).toBe('42501')
  })

  test('hapus semua data hanya mengenai pemintanya', async () => {
    current.client = b
    await deleteEverything()
    expect(await load()).toBeNull()
    current.client = a
    expect((await load())!.transactions).toHaveLength(1)
  })
})
