import type { PostgrestError } from '@supabase/supabase-js'
import { Failure } from '../failure'
import type { NestData } from '../finance/types'
import type { Actions } from '../store'
import {
  type AccountRow,
  type CategoryRow,
  fromAccount,
  fromCategory,
  fromTransaction,
  type TransactionRow,
  toAccount,
  toCategory,
  toTransaction,
} from './rows'
import { supabase } from './supabase'

const PAGE_SIZE = 1000
const BEFORE_ALL_IDS = '00000000-0000-0000-0000-000000000000'

// Kode PostgreSQL.
const FOREIGN_KEY = '23503'
const ALREADY_EXISTS = '23505'

/** null berarti pengguna baru yang belum mengisi apa pun. */
export async function loadData(signal: AbortSignal): Promise<NestData | null> {
  const [settings, accounts, categories, transactions] = await Promise.all([
    send(supabase.from('settings').select('payday').abortSignal(signal).maybeSingle<{ payday: number }>()),
    send(
      supabase
        .from('accounts')
        .select('id, name, opening_balance')
        .order('created_at')
        .abortSignal(signal)
        .overrideTypes<AccountRow[], { merge: false }>(),
    ),
    send(
      supabase
        .from('categories')
        .select('id, name, type, monthly_limit, is_fixed, keywords')
        .order('created_at')
        .abortSignal(signal)
        .overrideTypes<CategoryRow[], { merge: false }>(),
    ),
    loadTransactions(signal),
  ])
  if (!settings.data) return null
  return {
    payday: settings.data.payday,
    accounts: accounts.data!.map(toAccount),
    categories: categories.data!.map(toCategory),
    transactions: transactions.map(toTransaction),
  }
}

/**
 * Server membatasi jumlah baris per permintaan. Jumlah aslinya ikut diminta, supaya tidak ada transaksi
 * yang terpotong diam-diam lalu membuat saldonya salah.
 */
async function loadTransactions(signal: AbortSignal): Promise<TransactionRow[]> {
  const rows: TransactionRow[] = []
  for (;;) {
    const { data, count } = await send(
      supabase
        .from('transactions')
        .select('id, type, amount, date, note, account_id, to_account_id, category_id, created_at', { count: 'exact' })
        .gt('id', rows.at(-1)?.id ?? BEFORE_ALL_IDS)
        .order('id')
        .limit(PAGE_SIZE)
        .abortSignal(signal)
        .overrideTypes<TransactionRow[], { merge: false }>(),
    )
    rows.push(...data!)
    if (data!.length === 0 || data!.length === count) return rows
  }
}

/** Disimpan dengan id dari perangkat, jadi mengirim ulang tidak pernah membuat data ganda. */
export const save: Actions = {
  saveTransaction: (transaction) =>
    done(supabase.from('transactions').upsert(fromTransaction(transaction)), {
      [FOREIGN_KEY]: 'Akun atau kategorinya sudah dihapus di perangkat lain. Pilih lagi, lalu simpan.',
    }),
  deleteTransaction: (id) => done(supabase.from('transactions').delete().eq('id', id)),
  saveCategory: (category) => done(supabase.from('categories').upsert(fromCategory(category))),
  deleteCategory: (id) => done(supabase.from('categories').delete().eq('id', id)),
  saveAccount: (account) => done(supabase.from('accounts').upsert(fromAccount(account))),
  deleteAccount: (id) =>
    done(supabase.from('accounts').delete().eq('id', id), {
      [FOREIGN_KEY]: 'Akun ini masih dipakai transaksi.',
    }),
  savePayday: (payday) => done(supabase.from('settings').upsert({ payday })),
}

/**
 * Isian pertama disimpan sekaligus. false berarti di server sudah ada isian pertama: kiriman ini yang
 * tadi balasannya tidak sampai, atau dari perangkat lain. Yang berlaku yang di server.
 */
export async function startUsingNest({ payday, accounts, categories, transactions }: NestData): Promise<boolean> {
  const { error, status } = await supabase.rpc('start_using_nest', {
    payday,
    accounts: accounts.map(fromAccount),
    categories: categories.map(fromCategory),
    transactions: transactions.map(fromTransaction),
  })
  if (error && error.code !== ALREADY_EXISTS) throw toFailure(error, status)
  return !error
}

export const deleteEverything = () => done(supabase.rpc('delete_my_data'))

type Response = { error: PostgrestError | null; status: number }
type Reasons = Record<string, string>

async function send<Result extends Response>(request: PromiseLike<Result>, reasons?: Reasons): Promise<Result> {
  const response = await request
  if (response.error) throw toFailure(response.error, response.status, reasons)
  return response
}

async function done(request: PromiseLike<Response>, reasons?: Reasons): Promise<void> {
  await send(request, reasons)
}

function toFailure({ code }: PostgrestError, status: number, reasons: Reasons = {}): Failure {
  if (status === 0) return new Failure('Cek internetmu, lalu coba lagi.')
  return new Failure(reasons[code] ?? 'Server sedang bermasalah. Coba lagi sebentar lagi.')
}
