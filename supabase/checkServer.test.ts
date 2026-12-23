import { expect, test } from 'vitest'
import { checkServer } from './checkServer'

const denied = { status: 401, body: { code: '42501', message: 'permission denied for table' } }
const missing = { status: 404, body: { code: 'PGRST205', message: 'Could not find the table' } }
const ready = { status: 200, body: { external: { google: true, email: true }, disable_signup: true } }

/** Meniru jawaban Supabase, lalu mengembalikan nama pemeriksaan yang gagal. */
async function failuresOf(settings: { status: number; body: unknown }, tables: Record<string, { status: number; body: unknown }> = {}) {
  const asked: string[] = []
  const request = async (input: string | URL | Request, init?: RequestInit) => {
    const { pathname } = new URL(String(input))
    asked.push(`${init?.method ?? 'GET'} ${pathname}`)
    expect(init?.headers).toEqual({ apikey: 'sb_publishable_tes' })
    const { status, body } = pathname === '/auth/v1/settings' ? settings : (tables[pathname.split('/').at(-1)!] ?? denied)
    return new Response(JSON.stringify(body), { status })
  }
  const checks = await checkServer('https://nest-tes.supabase.co', 'sb_publishable_tes', request)
  expect(asked.every((line) => line.startsWith('GET ')), 'hanya membaca').toBe(true)
  return checks.filter(({ isOk }) => !isOk).map(({ name }) => name)
}

test('project yang sudah diatur dengan benar lolos semua', async () => {
  expect(await failuresOf(ready)).toEqual([])
})

test('satu tabel yang bisa dibaca tanpa masuk langsung ketahuan, walaupun masih kosong', async () => {
  expect(await failuresOf(ready, { accounts: { status: 200, body: [] } })).toEqual(['Tanpa masuk, datanya tidak bisa dibaca'])
})

test('pendaftaran yang masih terbuka dan login Google yang belum menyala diberi tahu', async () => {
  const fresh = { status: 200, body: { external: { google: false, email: true }, disable_signup: false } }
  expect(await failuresOf(fresh)).toEqual(['Login Google menyala', 'Pendaftaran sudah ditutup'])
})

test('migrasi yang belum dijalankan tidak dianggap bocor', async () => {
  const none = Object.fromEntries(['settings', 'accounts', 'categories', 'transactions'].map((table) => [table, missing]))
  expect(await failuresOf(ready, none)).toEqual(['Keempat tabelnya sudah ada'])
})

test('key yang salah berhenti di pemeriksaan pertama', async () => {
  expect(await failuresOf({ status: 401, body: { message: 'Invalid API key' } })).toEqual(['Alamat dan key dikenali Supabase'])
})
