import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

/**
 * Menjalankan migrasi di PostgreSQL sungguhan, lalu mencoba mengakses data orang lain. Yang ditiru
 * dari Supabase hanya tabel pengguna, auth.uid(), dan dua peran database.
 */
const folder = new URL('./migrations/', import.meta.url)
const migrations = readdirSync(folder)
  .sort()
  .map((file) => readFileSync(new URL(file, folder), 'utf8'))

const ani = '00000000-0000-4000-8000-00000000000a'
const budi = '00000000-0000-4000-8000-00000000000b'
const id = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`

let db: PGlite

/** Menjalankan perintah sebagai pengguna yang masuk, atau tamu kalau user kosong. */
async function as(user: string | null, sql: string, values: unknown[] = []) {
  await db.exec(`set role ${user ? 'authenticated' : 'anon'}; set request.jwt.claim.sub = '${user ?? ''}'`)
  try {
    return (await db.query<Record<string, unknown>>(sql, values)).rows
  } finally {
    await db.exec('reset role')
  }
}

const insertTransaction = (user: string, changes: Record<string, unknown> = {}) => {
  const row = { id: id(100), type: 'expense', amount: 25_000, date: '2026-12-22', account_id: id(1), ...changes }
  const columns = Object.keys(row)
  return as(
    user,
    `insert into transactions (${columns.join(', ')}) values (${columns.map((_, index) => `$${index + 1}`).join(', ')})`,
    Object.values(row),
  )
}

beforeAll(async () => {
  db = await PGlite.create()
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon; create role authenticated;
    grant usage on schema public, auth to anon, authenticated;
    insert into auth.users values ('${ani}'), ('${budi}');
  `)
  for (const migration of migrations) await db.exec(migration)
})

// Ani punya id 1 sampai 4, Budi 11 sampai 13.
beforeEach(async () => {
  await db.exec('truncate settings, accounts, categories, transactions')
  await as(ani, `select start_using_nest(25::smallint, $1, $2, '[]')`, [
    JSON.stringify([
      { id: id(1), name: 'BCA', opening_balance: 1_000_000 },
      { id: id(2), name: 'GoPay', opening_balance: 50_000 },
    ]),
    JSON.stringify([
      { id: id(3), name: 'Makan', type: 'expense', monthly_limit: 900_000, is_fixed: false, keywords: ['kopi'] },
      { id: id(4), name: 'Gaji', type: 'income', monthly_limit: null, is_fixed: false, keywords: [] },
    ]),
  ])
  await as(budi, `select start_using_nest(1::smallint, $1, $2, '[]')`, [
    JSON.stringify([{ id: id(11), name: 'Mandiri', opening_balance: 0 }]),
    JSON.stringify([
      { id: id(13), name: 'Makan', type: 'expense', monthly_limit: null, is_fixed: false, keywords: [] },
    ]),
  ])
})

describe('data orang lain', () => {
  it('semua tabel memakai Row Level Security', async () => {
    const { rows } = await db.query<{ relname: string }>(`
      select relname from pg_class join pg_namespace on pg_namespace.oid = relnamespace
      where nspname = 'public' and relkind = 'r' and not relrowsecurity`)
    expect(rows).toEqual([])
  })

  it('tidak bisa dibaca', async () => {
    await insertTransaction(ani)
    for (const table of ['settings', 'accounts', 'categories', 'transactions']) {
      expect(await as(budi, `select * from ${table} where user_id = $1`, [ani])).toEqual([])
      expect((await as(ani, `select * from ${table}`)).length).toBeGreaterThan(0)
    }
  })

  it('tidak bisa diubah atau dihapus', async () => {
    await insertTransaction(ani)
    expect(await as(budi, 'update transactions set amount = 1 returning id')).toEqual([])
    expect(await as(budi, 'delete from transactions returning id')).toEqual([])
    expect(await as(budi, 'delete from accounts where id = $1 returning id', [id(1)])).toEqual([])
    expect(await as(ani, 'select amount from transactions')).toEqual([{ amount: 25_000 }])
  })

  it('tidak bisa dibuat atas nama orang lain', async () => {
    await expect(insertTransaction(budi, { user_id: ani })).rejects.toThrow('row-level security')
    await insertTransaction(budi, { account_id: id(11) })
    await expect(as(budi, 'update transactions set user_id = $1', [ani])).rejects.toThrow('row-level security')
  })

  it('akun dan kategorinya tidak bisa dipakai di transaksi sendiri', async () => {
    await expect(insertTransaction(budi, { account_id: id(1) })).rejects.toThrow('foreign key')
    await expect(insertTransaction(budi, { account_id: id(11), category_id: id(3) })).rejects.toThrow('foreign key')
    await expect(
      insertTransaction(budi, { account_id: id(11), type: 'transfer', to_account_id: id(1) }),
    ).rejects.toThrow('foreign key')
  })

  it('tidak bisa ditimpa dengan mengirim id transaksi yang sama', async () => {
    await insertTransaction(ani)
    await expect(
      as(budi, `insert into transactions (id, type, amount, date, account_id)
        values ($1, 'expense', 1, '2026-12-22', $2) on conflict (id) do update set amount = excluded.amount`, [id(100), id(11)]),
    ).rejects.toThrow('row-level security')
  })

  it('tidak terlihat dan tidak bisa diisi tanpa masuk', async () => {
    for (const table of ['settings', 'accounts', 'categories', 'transactions']) {
      await expect(as(null, `select * from ${table}`)).rejects.toThrow('permission denied')
    }
    await expect(as(null, 'select delete_my_data()')).rejects.toThrow('permission denied')
  })
})

describe('aturan data', () => {
  it('kirim ulang dengan id yang sama ditolak, jadi tidak ada transaksi ganda', async () => {
    await insertTransaction(ani)
    await expect(insertTransaction(ani)).rejects.toThrow('duplicate key')
    expect(await as(ani, 'select count(*)::int as total from transactions')).toEqual([{ total: 1 }])
  })

  it.each([
    ['nol', 0],
    ['negatif', -1],
    ['di luar angka yang tepat di JavaScript', '9007199254740992'],
  ])('nominal %s ditolak', async (_, amount) => {
    await expect(insertTransaction(ani, { amount })).rejects.toThrow('check constraint')
  })

  it.each([
    ['transfer tanpa akun tujuan', { type: 'transfer' }],
    ['transfer ke akun yang sama', { type: 'transfer', to_account_id: id(1) }],
    ['transfer dengan kategori', { type: 'transfer', to_account_id: id(2), category_id: id(3) }],
    ['pengeluaran dengan akun tujuan', { to_account_id: id(2) }],
    ['pengeluaran dengan kategori pemasukan', { category_id: id(4) }],
    ['jenis yang tidak dikenal', { type: 'hadiah' }],
  ])('%s ditolak', async (_, changes) => {
    await expect(insertTransaction(ani, changes)).rejects.toThrow()
  })

  it('tanggal tidak bergeser karena zona waktu', async () => {
    await db.exec(`set timezone = 'Pacific/Honolulu'`)
    await insertTransaction(ani, { date: '2026-12-31' })
    expect(await as(ani, 'select date::text from transactions')).toEqual([{ date: '2026-12-31' }])
    await db.exec(`set timezone = 'UTC'`)
  })

  it('akun yang masih dipakai tidak bisa dihapus, kategori membuat transaksinya tanpa kategori', async () => {
    await insertTransaction(ani, { category_id: id(3) })
    await expect(as(ani, 'delete from accounts where id = $1', [id(1)])).rejects.toThrow('foreign key')
    await as(ani, 'delete from categories where id = $1', [id(3)])
    expect(await as(ani, 'select type, category_id from transactions')).toEqual([{ type: 'expense', category_id: null }])
  })

  it('batas belanja hanya untuk kategori pengeluaran', async () => {
    await expect(as(ani, 'update categories set monthly_limit = 1000 where id = $1', [id(4)])).rejects.toThrow('check constraint')
    await expect(as(ani, 'update categories set monthly_limit = 0 where id = $1', [id(3)])).rejects.toThrow('check constraint')
  })
})

describe('mulai dan hapus data', () => {
  it('pengisian pertama tersimpan seluruhnya atau tidak sama sekali', async () => {
    await as(budi, 'select delete_my_data()')
    const accounts = JSON.stringify([{ id: id(21), name: 'Tunai', opening_balance: 0 }])
    const broken = JSON.stringify([{ id: id(22), name: '', type: 'expense', is_fixed: false, keywords: [] }])
    await expect(as(budi, `select start_using_nest(1::smallint, $1, $2, '[]')`, [accounts, broken])).rejects.toThrow('check constraint')
    expect(await as(budi, 'select * from accounts')).toEqual([])
    expect(await as(budi, 'select * from settings')).toEqual([])
  })

  it('belanja sebelum memakai Nest ikut tersimpan di isian pertama', async () => {
    await as(budi, 'select delete_my_data()')
    const account = { id: id(21), name: 'Tunai', opening_balance: 900_000 }
    const spent = { id: id(121), type: 'expense', amount: 400_000, date: '2026-12-21', note: '', account_id: id(21), created_at: '2026-12-22T03:00:00Z' }
    await as(budi, `select start_using_nest(25::smallint, $1, '[]', $2)`, [JSON.stringify([account]), JSON.stringify([spent])])
    expect(await as(budi, 'select amount, account_id from transactions')).toEqual([{ amount: 400_000, account_id: id(21) }])
  })
  it('urutan akun mengikuti isian pertama', async () => {
    await as(budi, 'select delete_my_data()')
    const names = ['Tunai', 'BCA', 'GoPay', 'Dana', 'Mandiri']
    const accounts = names.map((name, index) => ({ id: id(60 - index), name, opening_balance: 0 }))
    await as(budi, `select start_using_nest(1::smallint, $1, '[]', '[]')`, [JSON.stringify(accounts)])
    const rows = await as(budi, 'select name from accounts order by created_at')
    expect(rows.map(({ name }) => name)).toEqual(names)
  })
  it('pengisian pertama tidak bisa dua kali', async () => {
    await expect(as(ani, `select start_using_nest(1::smallint, '[]', '[]', '[]')`)).rejects.toThrow('duplicate key')
  })

  it('menghapus semua data hanya mengenai milik sendiri', async () => {
    await insertTransaction(ani, { type: 'transfer', to_account_id: id(2) })
    await as(ani, 'select delete_my_data()')
    for (const table of ['settings', 'accounts', 'categories', 'transactions']) {
      expect(await as(ani, `select * from ${table}`)).toEqual([])
    }
    expect((await as(budi, 'select * from accounts')).length).toBe(1)
  })

  it('menghapus pengguna ikut menghapus datanya', async () => {
    await insertTransaction(ani)
    await db.exec(`begin; delete from auth.users where id = '${ani}'`)
    const { rows } = await db.query(`select id from transactions where user_id = '${ani}'`)
    await db.exec('rollback')
    expect(rows).toEqual([])
  })
})
