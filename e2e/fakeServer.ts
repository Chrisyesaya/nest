import { createHash } from 'node:crypto'
import type { Page, Route } from '@playwright/test'
import type { AccountRow, CategoryRow, TransactionRow } from '../src/server/rows'

export const SERVER_URL = 'https://nest-tes.supabase.co'
const SESSION_KEY = 'nest-session'
const HEADERS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': '*' }

type Row = { id: string }
type Trouble =
  /** Tidak sampai ke server. */
  | 'offline'
  /** Tersimpan di server, tapi balasannya tidak sampai. */
  | 'lost-response'
  /** Server menjawab dengan error. */
  | 'broken'

/**
 * Meniru Supabase seperlunya untuk menguji layar: login, sesi, empat tabel, dan dua fungsi. Aturan akses
 * dan datanya diuji di PostgreSQL sungguhan, lihat supabase/schema.test.ts. Jawaban loginnya mengikuti
 * kode sumber github.com/supabase/auth v2.200.0.
 */
export class FakeServer {
  payday: number | null = 25
  accounts: AccountRow[] = [
    { id: 'a0000000-0000-4000-8000-000000000001', name: 'BCA', opening_balance: 5_000_000 },
    { id: 'a0000000-0000-4000-8000-000000000002', name: 'GoPay', opening_balance: 200_000 },
  ]
  categories: CategoryRow[] = [
    { id: 'c0000000-0000-4000-8000-000000000001', name: 'Makan & minum', type: 'expense', monthly_limit: 3_000_000, is_fixed: false, keywords: ['kopi'] },
    { id: 'c0000000-0000-4000-8000-000000000002', name: 'Gaji', type: 'income', monthly_limit: null, is_fixed: false, keywords: ['gaji'] },
  ]
  transactions: TransactionRow[] = []

  /** Gangguan untuk permintaan menyimpan atau memuat berikutnya, sampai dikosongkan lagi. */
  trouble: Trouble | null = null
  delayMs = 0
  /** Yang dibawa kembali ke Nest dari halaman Google. */
  loginAnswer: Record<string, string> = { code: 'kode-login' }
  /** Bukti dari perangkat yang memulai login, dicocokkan saat kodenya ditukar. */
  private challenge = ''
  /** Apakah sesi yang lewat waktunya masih boleh diperpanjang. */
  canRefresh = false
  /** Hanya token perpanjangan terakhir yang berlaku. */
  refreshToken = 'perpanjangan-1'
  maxRows = 1000
  /** Contoh isinya "POST /rest/v1/transactions". */
  requests: string[] = []

  async attach(page: Page) {
    await page.route(`${SERVER_URL}/**`, (route) => this.answer(route))
  }

  private async answer(route: Route) {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: HEADERS })
    this.requests.push(`${request.method()} ${url.pathname}`)

    // Dijawab dengan keadaan saat permintaannya sampai, walaupun balasannya baru datang belakangan.
    const { trouble, delayMs } = this
    const isReached = trouble !== 'offline' && trouble !== 'broken'
    const answer = isReached ? this.handle(request.method(), url, request.postDataJSON()) : {}
    if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs))
    if (trouble === 'offline') return route.abort('internetdisconnected')
    if (trouble === 'broken') return this.reply(route, 500, { code: 'XX000', message: 'rahasia internal' })
    if (trouble === 'lost-response') return route.abort('timedout')
    return this.reply(route, answer.status ?? 200, answer.body, answer.headers)
  }

  private reply(route: Route, status: number, body?: unknown, headers?: Record<string, string>) {
    return route.fulfill({
      status,
      headers: { ...HEADERS, ...headers },
      contentType: 'application/json',
      body: body === undefined ? '' : JSON.stringify(body),
    })
  }

  private handle(method: string, url: URL, body: any): { status?: number; body?: unknown; headers?: Record<string, string> } {
    const name = url.pathname.split('/').at(-1)
    if (url.pathname.startsWith('/auth/v1/')) return this.handleAuth(name!, url, body)
    if (name === 'start_using_nest') {
      if (this.payday !== null) return { status: 409, body: { code: '23505', message: 'duplicate key' } }
      const { payday, accounts, categories, transactions } = body
      Object.assign(this, { payday, accounts, categories, transactions })
      return { status: 204 }
    }
    if (name === 'delete_my_data') {
      Object.assign(this, { payday: null, accounts: [], categories: [], transactions: [] })
      return { status: 204 }
    }
    if (name === 'settings') {
      if (method === 'POST') this.payday = body.payday
      return { status: method === 'POST' ? 201 : 200, body: this.payday === null ? [] : [{ payday: this.payday }] }
    }

    const table = name as 'accounts' | 'categories' | 'transactions'
    const rows = this[table] as Row[]
    if (method === 'POST') {
      Object.assign(this, { [table]: [...rows.filter(({ id }) => id !== body.id), body] })
      return { status: 201 }
    }
    if (method === 'DELETE') {
      const id = url.searchParams.get('id')!.replace('eq.', '')
      if (table === 'accounts' && this.transactions.some((row) => row.account_id === id || row.to_account_id === id)) {
        return { status: 409, body: { code: '23503', message: 'violates foreign key constraint' } }
      }
      Object.assign(this, { [table]: rows.filter((row) => row.id !== id) })
      return { status: 204 }
    }
    if (table !== 'transactions') return { body: rows }
    const after = url.searchParams.get('id')!.replace('gt.', '')
    const matching = rows.filter(({ id }) => id > after).sort((a, b) => (a.id < b.id ? -1 : 1))
    const page = matching.slice(0, Math.min(this.maxRows, Number(url.searchParams.get('limit'))))
    return { body: page, headers: { 'content-range': `0-${page.length}/${matching.length}` } }
  }

  private handleAuth(name: string, url: URL, body: any) {
    if (name === 'authorize') {
      this.challenge = url.searchParams.get('code_challenge')!
      const back = new URL(url.searchParams.get('redirect_to')!)
      for (const [key, value] of Object.entries(this.loginAnswer)) back.searchParams.set(key, value)
      return { status: 302, headers: { location: back.href } }
    }
    if (name !== 'token') return { status: 204 }

    if (url.searchParams.get('grant_type') === 'pkce') {
      const proof = createHash('sha256').update(body.code_verifier).digest('base64url')
      if (body.auth_code === this.loginAnswer.code && proof === this.challenge) return { body: this.openSession() }
      return { status: 400, body: { error_code: 'bad_code_verifier', msg: 'code challenge does not match' } }
    }
    if (this.canRefresh && body.refresh_token === this.refreshToken) return { body: this.openSession() }
    return { status: 400, body: { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' } }
  }

  /** Tiap sesi baru membawa token perpanjangan baru, dan yang lama tidak berlaku lagi. */
  private openSession() {
    this.refreshToken = `perpanjangan-${Number(this.refreshToken.split('-')[1]) + 1}`
    return createSession(VALID_UNTIL, this.refreshToken)
  }
}

const VALID_UNTIL = Date.parse('2099-01-01') / 1000

const createSession = (expiresAt: number, refreshToken = 'perpanjangan-1') => ({
  access_token: 'token-tes',
  refresh_token: refreshToken,
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: expiresAt,
  user: {
    id: '00000000-0000-4000-8000-00000000000a',
    email: 'pemilik@contoh.id',
    user_metadata: {},
    app_metadata: {},
    aud: 'authenticated',
    created_at: '2026-12-01T00:00:00Z',
  },
})

/** Menaruh sesi di browser, seperti sesudah login Google. */
export async function signIn(page: Page, { isExpired = false } = {}) {
  const session = createSession(isExpired ? 1 : VALID_UNTIL)
  // Hanya diisi sekali per tes, supaya keluar benar-benar menghapusnya.
  await page.goto('/favicon.svg')
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [SESSION_KEY, JSON.stringify(session)])
}

export const storedSession = (page: Page) => page.evaluate((key) => localStorage.getItem(key), SESSION_KEY)
