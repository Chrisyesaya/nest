import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'
import { FakeServer, SERVER_URL, signIn, storedSession } from './fakeServer'
import { collectProblems } from './problems'

let server: FakeServer

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-22T10:00:00+07:00') })
  server = new FakeServer()
  await server.attach(page)
})

const panel = (page: Page) => page.locator('[data-panel]')

/** Kembali ke aplikasi setelah meninggalkannya beberapa saat. */
async function comeBack(page: Page, afterSeconds = 60) {
  // Hanya tanggalnya yang dimajukan. Kalau semua jam dilompatkan, animasinya ikut tertahan selama itu.
  const now = await page.evaluate(() => Date.now())
  await page.clock.setSystemTime(now + afterSeconds * 1_000)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
}

async function openForm(page: Page, sentence: string) {
  await page.getByRole('button', { name: 'Catat' }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill(sentence)
}

test.describe('sebelum masuk', () => {
  test('login Google memakai PKCE dan kembali ke Nest', async ({ page }) => {
    await page.goto('/')
    const [request] = await Promise.all([
      page.waitForRequest((request) => request.url().startsWith(`${SERVER_URL}/auth/v1/authorize`)),
      page.getByRole('button', { name: 'Masuk dengan Google' }).click(),
    ])
    const params = new URL(request.url()).searchParams
    expect(params.get('provider')).toBe('google')
    expect(params.get('redirect_to')).toBe(new URL(page.url()).origin)
    expect(params.get('code_challenge_method')).toBe('s256')
  })

  test('login utuh: dari tombol Google sampai datanya terbuka, dan tetap masuk setelahnya', async ({ page }) => {
    const problems = collectProblems(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Masuk dengan Google' }).click()
    await expect(panel(page)).toContainText('Rp1.000.000')
    await expect(page).toHaveURL('/')
    expect(JSON.parse((await storedSession(page))!)).toMatchObject({ refresh_token: 'perpanjangan-2' })

    await page.reload()
    await expect(panel(page)).toContainText('Rp1.000.000')
    expect(server.requests.filter((request) => request.includes('/auth/'))).toEqual([
      'GET /auth/v1/authorize',
      'POST /auth/v1/token',
    ])

    // Setelah keluar, tidak ada sisa apa pun di perangkat ini.
    await page.getByRole('link', { name: 'Pengaturan' }).click()
    await page.getByRole('button', { name: 'Keluar' }).click()
    await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible()
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
    expect(problems).toEqual([])
  })

  test('kode login curian tidak bisa dipakai di perangkat lain', async ({ page }) => {
    // Perangkat ini tidak pernah memulai login, jadi tidak punya buktinya.
    await page.goto('/?code=kode-login')
    await expect(page.getByRole('alert')).toContainText('Belum berhasil masuk')
    expect(await storedSession(page)).toBeNull()
  })

  test('batal di halaman Google memberi tahu, dan bisa dicoba lagi', async ({ page }) => {
    server.loginAnswer = { error: 'access_denied', error_description: 'The user denied the request' }
    await page.goto('/')
    await page.getByRole('button', { name: 'Masuk dengan Google' }).click()
    await expect(page.getByRole('alert')).toContainText('Belum berhasil masuk. Coba lagi.')
    await expect(page).toHaveURL('/')

    server.loginAnswer = { code: 'kode-kedua' }
    await page.getByRole('button', { name: 'Masuk dengan Google' }).click()
    await expect(panel(page)).toContainText('Rp1.000.000')
  })

  test('akun selain pemiliknya diarahkan ke demo', async ({ page }) => {
    server.loginAnswer = { error: 'access_denied', error_code: 'signup_disabled', error_description: 'Signups not allowed for this instance' }
    await page.goto('/')
    await page.getByRole('button', { name: 'Masuk dengan Google' }).click()
    await expect(page.getByRole('alert')).toContainText('bukan pemilik Nest ini')
    await expect(page).toHaveURL('/')
    await page.getByRole('link', { name: 'Coba demonya dulu' }).click()
    await expect(page.getByText('Mode demo.')).toBeVisible()
  })

  test('login yang gagal di langkah terakhir diberi tahu', async ({ page }) => {
    await page.goto('/?code=kode-yang-gagal-ditukar')
    await expect(page.getByRole('alert')).toContainText('Belum berhasil masuk')
    await expect(page).toHaveURL('/')
  })

  test('kembali dari halaman Google membuka lagi tombolnya', async ({ page }) => {
    await page.route(`${SERVER_URL}/auth/v1/authorize**`, (route) => route.fulfill({ status: 204 }))
    await page.goto('/')
    await page.getByRole('button', { name: 'Masuk dengan Google' }).click()
    await expect(page.getByRole('button', { name: 'Membuka Google…' })).toBeVisible()
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible()
  })

  test('demo tidak pernah menghubungi server, walaupun sedang ada sesi', async ({ page }) => {
    await signIn(page)
    await page.goto('/demo')
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('status')).toContainText('dicatat')
    expect(server.requests).toEqual([])
  })
})

test.describe('sesudah masuk', () => {
  test.beforeEach(async ({ page }) => signIn(page))

  test('transaksi tersimpan di server dan tetap ada setelah dimuat ulang', async ({ page }) => {
    const problems = collectProblems(page)
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    await openForm(page, 'kopi 25rb gopay')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(panel(page)).toContainText('Rp975.000')
    expect(server.transactions).toMatchObject([{ amount: 25_000, date: '2026-12-22', note: 'Kopi', account_id: server.accounts[1]!.id }])

    await page.reload()
    await expect(panel(page)).toContainText('Rp975.000')
    expect(problems).toEqual([])
  })

  test('selama menyimpan tombolnya terkunci, dan kabar berhasil baru muncul sesudahnya', async ({ page }) => {
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    server.delayMs = 1_000
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).dblclick()
    const button = page.getByRole('button', { name: 'Menyimpan…' })
    await expect(button).toHaveAttribute('aria-disabled', 'true')
    await button.click({ force: true })
    await expect(page.getByRole('status')).toBeEmpty()
    await expect(page.getByRole('status')).toContainText('Kopi Rp25.000 dicatat')
    expect(server.requests.filter((request) => request === 'POST /rest/v1/transactions')).toHaveLength(1)
  })

  for (const [trouble, reason, saved] of [
    ['offline', 'Cek internetmu', 0],
    ['broken', 'Server sedang bermasalah', 0],
    ['lost-response', 'Cek internetmu', 1],
  ] as const) {
    test(`gagal menyimpan (${trouble}) tidak menghilangkan isian, dan mengulang tetap satu transaksi`, async ({ page }) => {
      await page.goto('/')
      await expect(panel(page)).toContainText('Rp1.000.000')
      await openForm(page, 'kopi 25rb')
      server.trouble = trouble
      await page.getByRole('button', { name: 'Simpan' }).click()
      await expect(page.getByRole('alert')).toContainText(`Belum tersimpan. ${reason}`)
      await expect(page.getByRole('alert')).not.toContainText('rahasia')
      await expect(page.getByLabel('Ketik transaksi dalam satu kalimat')).toHaveValue('kopi 25rb')
      expect(server.transactions).toHaveLength(saved)

      server.trouble = null
      await page.getByRole('button', { name: 'Simpan' }).click()
      await expect(page.getByText('Kopi Rp25.000 dicatat')).toBeVisible()
      await expect(panel(page)).toContainText('Rp975.000')
      expect(server.transactions).toHaveLength(1)
    })
  }

  test('menutup sheet saat masih menyimpan tidak mengganggu catatan berikutnya', async ({ page }) => {
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    server.delayMs = 1_500
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await page.getByRole('button', { name: 'Tutup' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await openForm(page, 'bakso 20rb')
    await expect(page.getByRole('status')).toContainText('Kopi Rp25.000 dicatat')
    // Lebih lama dari animasi menutup sheet.
    await page.waitForTimeout(600)
    await expect(page.getByLabel('Ketik transaksi dalam satu kalimat')).toHaveValue('bakso 20rb')
  })

  test('gagal menyimpan setelah sheet ditutup tetap dikabarkan, dan bisa dicoba lagi', async ({ page }) => {
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    server.delayMs = 1_000
    server.trouble = 'offline'
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await page.getByRole('button', { name: 'Tutup' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Belum tersimpan' })).toBeVisible()

    server.trouble = null
    await page.getByRole('status').getByRole('button', { name: 'Coba lagi' }).last().click()
    await expect(page.getByRole('status').filter({ hasText: 'Kopi Rp25.000 dicatat' })).toBeVisible()
    expect(server.transactions).toHaveLength(1)
  })

  test('kabar gagal menyimpan tidak tergeser oleh kabar berhasil sesudahnya', async ({ page }) => {
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    server.delayMs = 1_000
    server.trouble = 'offline'
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await page.getByRole('button', { name: 'Tutup' }).click()
    const problem = page.getByRole('status').filter({ hasText: 'Belum tersimpan' })
    await expect(problem).toBeVisible()

    Object.assign(server, { trouble: null, delayMs: 0 })
    await openForm(page, 'bakso 20rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByText('Bakso Rp20.000 dicatat')).toBeVisible()
    // Kabar biasa hilang sendiri setelah enam detik, yang bermasalah tidak.
    await expect(page.getByText('Bakso Rp20.000 dicatat')).toHaveCount(0, { timeout: 9_000 })
    await expect(problem).toBeVisible()

    await problem.getByRole('button', { name: 'Coba lagi' }).click()
    await expect(page.getByText('Kopi Rp25.000 dicatat')).toBeVisible()
    await expect(problem).toHaveCount(0)
    expect(server.transactions).toHaveLength(2)
  })

  test('perubahan dari perangkat lain muncul saat aplikasi dibuka lagi', async ({ page }) => {
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    server.transactions.push({
      id: 'b0000000-0000-4000-8000-000000000001',
      type: 'expense',
      amount: 100_000,
      date: '2026-12-22',
      note: 'Dari laptop',
      account_id: server.accounts[0]!.id,
      to_account_id: null,
      category_id: null,
      created_at: '2026-12-22T02:00:00+00:00',
    })
    await comeBack(page)
    await expect(panel(page)).toContainText('Rp900.000')
    await expect(page.getByRole('button', { name: /Dari laptop/ })).toBeVisible()
  })

  test('berpindah aplikasi sebentar tidak mengunduh ulang semuanya', async ({ page }) => {
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    const before = server.requests.length
    await comeBack(page, 5)
    await page.waitForTimeout(500)
    expect(server.requests).toHaveLength(before)
  })

  test('data lama tetap terlihat dengan peringatan kalau gagal diperbarui', async ({ page }) => {
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
    server.trouble = 'offline'
    await comeBack(page)
    await expect(page.getByText('Data di layar mungkin belum terbaru.')).toBeVisible()
    await expect(panel(page)).toContainText('Rp1.000.000')

    server.trouble = null
    await page.getByRole('button', { name: 'Coba lagi' }).click()
    await expect(page.getByText('Data di layar mungkin belum terbaru.')).toBeHidden()
  })

  test('gagal memuat memberi alasan dan bisa dicoba lagi', async ({ page }) => {
    server.trouble = 'offline'
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('Datamu belum bisa dibuka')
    server.trouble = null
    await page.getByRole('button', { name: 'Coba lagi' }).click()
    await expect(panel(page)).toContainText('Rp1.000.000')
  })

  test('transaksi yang banyak dimuat semua, walaupun server membatasi jumlah barisnya', async ({ page }) => {
    server.maxRows = 100
    server.transactions = Array.from({ length: 250 }, (_, index) => ({
      id: `d0000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      type: 'expense',
      amount: 1_000,
      date: '2026-12-22',
      note: '',
      account_id: server.accounts[0]!.id,
      to_account_id: null,
      category_id: null,
      created_at: '2026-12-22T02:00:00+00:00',
    }))
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp750.000')
  })

  test('sesi yang berakhir kembali ke login dengan penjelasan', async ({ page }) => {
    await signIn(page, { isExpired: true })
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('Sesimu berakhir')
    expect(await storedSession(page)).toBeNull()
    expect(server.requests.filter((request) => request.includes('/rest/'))).toEqual([])
  })

  test('sesi diperpanjang sendiri, selalu dengan token yang terbaru', async ({ page }) => {
    server.canRefresh = true
    await signIn(page, { isExpired: true })
    for (const latest of ['perpanjangan-2', 'perpanjangan-3']) {
      await page.goto('/')
      await expect(panel(page)).toContainText('Rp1.000.000')
      const session = JSON.parse((await storedSession(page))!)
      expect(session.refresh_token).toBe(latest)
      await page.evaluate((text) => localStorage.setItem('nest-session', text), JSON.stringify({ ...session, expires_at: 1 }))
    }
  })

  test('sesi yang belum bisa diperpanjang karena offline tidak dianggap berakhir', async ({ page }) => {
    await signIn(page, { isExpired: true })
    server.trouble = 'offline'
    await page.goto('/')
    await expect(page.getByRole('alert')).toContainText('Datamu belum bisa dibuka', { timeout: 10_000 })
    expect(await storedSession(page)).not.toBeNull()

    // Begitu tersambung lagi, tidak perlu masuk ulang.
    server.trouble = null
    server.canRefresh = true
    await page.getByRole('button', { name: 'Coba lagi' }).click()
    await expect(panel(page)).toContainText('Rp1.000.000')
  })
})

test('pengguna baru mengisi satu formulir lalu langsung melihat jatahnya', async ({ page }) => {
  Object.assign(server, { payday: null, accounts: [], categories: [] })
  await signIn(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mulai')

  // Tanpa isian, yang kurang langsung ditunjukkan.
  await page.getByRole('button', { name: 'Mulai pakai Nest' }).click()
  await expect(page.getByText('Pilih tanggal gajianmu.')).toBeVisible()
  await expect(page.getByLabel('Tiap tanggal')).toBeFocused()

  await page.getByLabel('Nama akun 2').fill('BCA')
  await page.getByLabel('Saldo BCA').fill('4,25jt')
  await page.getByLabel('Tiap tanggal').selectOption('25')
  await page.getByLabel('Makan & minum').fill('1,5jt')
  await page.getByLabel('Kos').fill('1,2jt')
  await expect(page.getByText('Rp500.000')).toBeVisible()
  await page.getByLabel('Terpakai sejak 25 Nov').fill('900rb')
  await expect(page.getByText('Rp200.000')).toBeVisible()

  server.trouble = 'lost-response'
  await page.getByRole('button', { name: 'Mulai pakai Nest' }).click()
  await expect(page.getByRole('alert')).toContainText('Belum tersimpan')
  server.trouble = null
  await page.getByRole('button', { name: 'Mulai pakai Nest' }).click()

  await expect(panel(page)).toContainText('Masih aman dipakai')
  await expect(panel(page)).toContainText('Rp200.000')
  // Saldonya tetap yang diisi pengguna: Rp4.250.000.
  await expect(page.locator('dl', { hasText: 'Total saldo' })).toContainText('Rp4.250.000')
  expect(server.transactions).toHaveLength(1)
  expect(server.categories.filter(({ is_fixed }) => is_fixed).map(({ name }) => name)).toEqual(['Kos'])
})

test.describe('pengaturan', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
  })
  const openSettings = (page: Page) => page.getByRole('link', { name: 'Pengaturan' }).click()

  test('akun ditambah, dicocokkan saldonya, lalu dihapus', async ({ page }) => {
    await openForm(page, 'kopi 25rb gopay')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('status')).toContainText('dicatat')
    await openSettings(page)

    await page.getByRole('button', { name: 'Tambah akun' }).click()
    await page.getByLabel('Nama').fill('gopay')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByText('Nama akun ini sudah ada.')).toBeVisible()
    await page.getByLabel('Nama').fill('Dana')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('button', { name: /^Dana/ })).toContainText('Rp0')

    // GoPay tercatat Rp175.000, padahal di aplikasinya Rp180.000.
    await page.getByRole('button', { name: /^GoPay/ }).click()
    await expect(page.getByLabel('Saldo sekarang')).toHaveValue('Rp175.000')
    await expect(page.getByText('masih punya transaksi')).toBeVisible()
    await page.getByLabel('Saldo sekarang').fill('180rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('button', { name: /^GoPay/ })).toContainText('Rp180.000')
    expect(server.accounts.find(({ name }) => name === 'GoPay')!.opening_balance).toBe(205_000)
    expect(server.transactions).toHaveLength(1)

    await page.getByRole('button', { name: /^Dana/ }).click()
    await page.getByRole('button', { name: 'Hapus akun' }).click()
    await expect(page.getByRole('button', { name: /^Dana/ })).toHaveCount(0)
    expect(server.accounts).toHaveLength(2)
  })

  test('saldo yang dicocokkan tetap tepat walaupun ada transaksi baru dari HP yang belum terlihat', async ({ page }) => {
    await openSettings(page)
    await page.getByRole('button', { name: /^BCA/ }).click()
    await expect(page.getByLabel('Saldo sekarang')).toHaveValue('Rp5.000.000')

    // Laptopnya dibiarkan terbuka, sementara di HP dicatat belanja Rp100.000. Di aplikasi bank sisanya Rp4.900.000.
    server.transactions.push({
      id: 'b0000000-0000-4000-8000-000000000001',
      type: 'expense',
      amount: 100_000,
      date: '2026-12-22',
      note: 'Dari HP',
      account_id: server.accounts[0]!.id,
      to_account_id: null,
      category_id: null,
      created_at: '2026-12-22T02:00:00+00:00',
    })
    await page.getByLabel('Saldo sekarang').fill('4,9jt')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('status')).toContainText('BCA diubah')

    await page.reload()
    await openSettings(page)
    await expect(page.getByRole('button', { name: /^BCA/ })).toContainText('Rp4.900.000')
  })

  test('jendela yang terlihat terus ikut diperbarui saat diklik lagi', async ({ page }) => {
    // Berpindah ke jendela lain di laptop tidak menyembunyikan halamannya, jadi browser tidak memberi kabar lewat visibilitychange.
    const now = await page.evaluate(() => Date.now())
    await page.clock.setSystemTime(now + 60_000)
    server.accounts[0]!.opening_balance = 4_000_000
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await openSettings(page)
    await expect(page.getByRole('button', { name: /^BCA/ })).toContainText('Rp4.000.000')
  })

  test('mengganti nama akun tidak menyentuh saldonya, walaupun datanya baru diperbarui', async ({ page }) => {
    await openSettings(page)
    server.transactions.push({
      id: 'b0000000-0000-4000-8000-000000000001',
      type: 'expense',
      amount: 100_000,
      date: '2026-12-22',
      note: '',
      account_id: server.accounts[0]!.id,
      to_account_id: null,
      category_id: null,
      created_at: '2026-12-22T02:00:00+00:00',
    })
    server.delayMs = 1_000
    await comeBack(page)
    await page.getByRole('button', { name: /^BCA/ }).click()
    await expect(page.getByLabel('Saldo sekarang')).toHaveValue('Rp5.000.000')
    await expect(page.getByLabel('Saldo sekarang')).toHaveValue('Rp4.900.000')
    await page.getByLabel('Nama').fill('BCA utama')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('button', { name: /^BCA utama/ })).toContainText('Rp4.900.000')
    expect(server.accounts.find(({ name }) => name === 'BCA utama')!.opening_balance).toBe(5_000_000)
  })

  test('tanggal gajian yang diubah menghitung ulang jatah', async ({ page }) => {
    await openSettings(page)
    await page.getByLabel('Tiap tanggal').selectOption('1')
    await expect(page.getByRole('status')).toContainText('Gajian tiap tanggal 1')
    expect(server.payday).toBe(1)
    await page.getByRole('link', { name: 'Hari ini' }).click()
    // 22 sampai 31 Desember: 10 hari.
    await expect(panel(page)).toContainText('Rp300.000')
  })

  test('ekspor CSV berisi transaksi yang sama', async ({ page }) => {
    await openForm(page, 'kopi 25rb gopay')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await openSettings(page)
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Ekspor transaksi ke CSV' }).click(),
    ])
    expect(file.suggestedFilename()).toBe('nest-2026-12-22.csv')
    expect(readFileSync(await file.path(), 'utf8')).toBe(
      '\uFEFFTanggal,Jenis,Nominal,Kategori,Akun,Ke akun,Catatan\r\n2026-12-22,Pengeluaran,25000,Makan & minum,GoPay,,Kopi\r\n',
    )
  })

  test('hapus semua data meminta persetujuan, lalu kembali ke isian pertama', async ({ page }) => {
    await openSettings(page)
    await page.getByRole('button', { name: 'Hapus semua data' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Hapus semua data' }).click()
    await expect(dialog.getByRole('alert').filter({ hasText: 'tidak bisa dikembalikan' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Batal' }).click()
    expect(server.accounts).toHaveLength(2)

    await dialog.getByRole('button', { name: 'Hapus semua data' }).click()
    await dialog.getByRole('button', { name: 'Ya, hapus' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mulai')
    expect(server).toMatchObject({ payday: null, accounts: [], categories: [], transactions: [] })
    await expect(page).toHaveURL('/')
  })

  test('muatan lama yang datang belakangan tidak mengembalikan data yang sudah dihapus', async ({ page }) => {
    await openSettings(page)
    await page.getByRole('button', { name: 'Hapus semua data' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Hapus semua data' }).click()
    server.delayMs = 2_000
    await comeBack(page)
    await expect.poll(() => server.requests.filter((request) => request === 'GET /rest/v1/transactions').length).toBe(2)
    server.delayMs = 0
    await dialog.getByRole('button', { name: 'Ya, hapus' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mulai')
    await page.waitForTimeout(2_500)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mulai')
  })

  test('Batal tidak bisa ditekan selama penghapusannya berjalan', async ({ page }) => {
    await openSettings(page)
    await page.getByRole('button', { name: 'Hapus semua data' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Hapus semua data' }).click()
    server.delayMs = 1_000
    await dialog.getByRole('button', { name: 'Ya, hapus' }).click()
    await expect(dialog.getByRole('button', { name: 'Menghapus…' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Batal' })).toHaveAttribute('aria-disabled', 'true')
  })

  test('keluar menghapus sesi dan datanya dari layar', async ({ page }) => {
    await openSettings(page)
    await page.getByRole('button', { name: 'Keluar' }).click()
    await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(await storedSession(page)).toBeNull()
    // Token perpanjangannya ikut dicabut di server, jadi salinannya tidak berguna.
    expect(server.requests).toContain('POST /auth/v1/logout')
    await page.goBack()
    await expect(page.getByText('BCA')).toHaveCount(0)
  })
})

test('keluar tetap berhasil walaupun sedang offline', async ({ page }) => {
  await signIn(page)
  await page.goto('/pengaturan')
  await expect(page.getByRole('button', { name: /^BCA/ })).toBeVisible()
  server.trouble = 'offline'
  await page.getByRole('button', { name: 'Keluar' }).click()
  await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible()
  expect(await storedSession(page)).toBeNull()
})

test('isian pertama yang sudah dibuat di perangkat lain tidak tampil seolah tersimpan', async ({ page }) => {
  const saved = { payday: server.payday, accounts: server.accounts, categories: server.categories }
  Object.assign(server, { payday: null, accounts: [], categories: [] })
  await signIn(page)
  await page.goto('/')
  await page.getByLabel('Saldo Tunai').fill('300rb')
  await page.getByLabel('Tiap tanggal').selectOption('1')

  Object.assign(server, saved)
  // Muat ulangnya sengaja digagalkan: isiannya harus tetap ada, bukan dianggap tersimpan.
  const isLoading = (url: URL) => url.pathname.startsWith('/rest/v1/') && !url.pathname.includes('/rpc/')
  await page.route(isLoading, (route) => route.abort())
  await page.getByRole('button', { name: 'Mulai pakai Nest' }).click()
  await expect(page.getByRole('alert')).toContainText('Belum tersimpan')

  await page.unroute(isLoading)
  await page.getByRole('button', { name: 'Mulai pakai Nest' }).click()
  await expect(panel(page)).toContainText('Masih aman dipakai')
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  await expect(page.getByRole('button', { name: /^BCA/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Tunai/ })).toHaveCount(0)
})

test('bagian aplikasi yang gagal dimuat memberi jalan keluar, bukan halaman kosong', async ({ page }) => {
  await page.route('**/assets/AccountApp-*.js', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Nest berhenti')
  await page.unroute('**/assets/AccountApp-*.js')
  await page.getByRole('button', { name: 'Muat ulang' }).click()
  await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible()
})
