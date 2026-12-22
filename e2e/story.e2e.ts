import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'
import { FakeServer } from './fakeServer'
import { collectProblems } from './problems'

/**
 * Dua periode gajian dari sudut pandang satu orang, di dua perangkat dengan satu server. Semua angkanya
 * dihitung dengan tangan di komentar, jadi bisa diperiksa tanpa membaca kode aplikasinya.
 */

const panel = (page: Page) => page.locator('[data-panel]')
const total = (page: Page) => page.locator('dl', { hasText: 'Total saldo' })
const openTab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name }).click()

async function record(page: Page, sentence: string) {
  await page.getByRole('button', { name: 'Catat' }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill(sentence)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

/** Kabar sebelumnya masih memudar saat yang baru muncul, dan tidak boleh bisa ditekan lagi. */
const undo = (page: Page) =>
  page.getByRole('status').locator(':scope > :not([inert])').getByRole('button', { name: 'Urungkan' }).click()

/** Membuka aplikasinya lagi di waktu lain, seperti mengambil HP dari saku. */
async function openAt(page: Page, moment: string) {
  await page.clock.setSystemTime(new Date(`${moment}+07:00`))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
}

test('dua periode gajian di HP dan laptop, dari isian pertama sampai masuk lagi', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000)
  const server = new FakeServer()
  Object.assign(server, { payday: null, accounts: [], categories: [] })
  const problems = collectProblems(page)
  const phone = page

  await test.step('25 Desember, hari gajian: masuk dan mengisi formulir pertama', async () => {
    await phone.clock.install({ time: new Date('2026-12-25T08:00:00+07:00') })
    await server.attach(phone)
    await phone.goto('/')
    await phone.getByRole('button', { name: 'Masuk dengan Google' }).click()

    await phone.getByLabel('Saldo Tunai').fill('300rb')
    await phone.getByLabel('Nama akun 2').fill('BCA')
    await phone.getByLabel('Saldo BCA').fill('1,5jt')
    await phone.getByLabel('Nama akun 3').fill('GoPay')
    await phone.getByLabel('Saldo GoPay').fill('100rb')
    await phone.getByLabel('Tiap tanggal').selectOption('25')
    await phone.getByLabel('Makan & minum').fill('1,5jt')
    await phone.getByLabel('Transport').fill('310rb')
    await phone.getByLabel('Kos').fill('1,2jt')
    // Belanja 1.500.000 + 310.000 = 1.810.000. Dibagi 31 hari (25 Des sampai 24 Jan) = 58.387.
    await expect(phone.getByText('Jatah per hari, 31 hari sampai gajian')).toBeVisible()
    await expect(phone.getByText('Rp58.387')).toBeVisible()
    await phone.getByRole('button', { name: 'Mulai pakai Nest' }).click()
    await expect(panel(phone)).toContainText('Rp58.387')
    await expect(total(phone)).toContainText('Rp1.900.000')
  })

  await test.step('gaji, bayar kos, dan mengisi GoPay tidak mengubah jatah', async () => {
    await record(phone, 'gaji 5jt bca')
    await expect(total(phone)).toContainText('Rp6.900.000')
    await record(phone, 'kos 1,2jt bca')
    await expect(total(phone)).toContainText('Rp5.700.000')
    await record(phone, 'top up gopay 500rb dari bca')
    await expect(total(phone)).toContainText('Rp5.700.000')
    await expect(panel(phone)).toContainText('Rp58.387')
  })

  await test.step('kopi salah catat, diperbaiki, terhapus, lalu dikembalikan', async () => {
    await record(phone, 'kopi 25rb gopay')
    await expect(panel(phone)).toContainText('Rp33.387') // 58.387 - 25.000
    await phone.getByRole('button', { name: /^Kopi/ }).click()
    await phone.getByLabel('Nominal').fill('30rb')
    await phone.getByRole('button', { name: 'Simpan' }).click()
    await expect(panel(phone)).toContainText('Rp28.387')

    await phone.getByRole('button', { name: /^Kopi/ }).click()
    await phone.getByRole('button', { name: 'Hapus transaksi' }).click()
    await expect(panel(phone)).toContainText('Rp58.387')
    await undo(phone)
    await expect(panel(phone)).toContainText('Rp28.387')
    await expect(total(phone)).toContainText('Rp5.670.000')
  })

  await test.step('Anggaran menunjukkan sisa yang sama', async () => {
    await openTab(phone, 'Anggaran')
    await expect(panel(phone)).toContainText('Rp1.780.000') // 1.810.000 - 30.000
    await expect(phone.getByRole('button', { name: /^Makan/ })).toContainText('sisa Rp1.470.000')
    await expect(phone.getByRole('button', { name: /^Kos/ })).toContainText('lunas')
    await openTab(phone, 'Hari ini')
  })

  const laptopContext = await browser.newContext({
    baseURL,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    viewport: { width: 1280, height: 800 },
    serviceWorkers: 'block',
  })
  const laptop = await laptopContext.newPage()

  await test.step('26 Desember: bensin dicatat di laptop, lalu terlihat di HP', async () => {
    await laptop.clock.install({ time: new Date('2026-12-26T19:00:00+07:00') })
    await server.attach(laptop)
    await laptop.goto('/')
    await laptop.getByRole('button', { name: 'Masuk dengan Google' }).click()
    // 1.780.000 dibagi 30 hari = 59.333.
    await expect(panel(laptop)).toContainText('Rp59.333')
    await record(laptop, 'bensin 50rb bca')
    await expect(panel(laptop)).toContainText('Rp9.333')

    await openAt(phone, '2026-12-26T21:00:00')
    await expect(panel(phone)).toContainText('Rp9.333')
    await expect(total(phone)).toContainText('Rp5.620.000')
  })

  await test.step('internet putus saat mencatat: isiannya tetap ada, dan tidak jadi dobel', async () => {
    server.trouble = 'lost-response'
    await phone.getByRole('button', { name: 'Catat' }).click()
    await phone.getByLabel('Ketik transaksi dalam satu kalimat').fill('nasi goreng 20rb gopay')
    await phone.getByRole('button', { name: 'Simpan' }).click()
    await expect(phone.getByRole('alert')).toContainText('Belum tersimpan. Cek internetmu')
    server.trouble = null
    await phone.getByRole('button', { name: 'Simpan' }).click()
    await expect(phone.getByRole('dialog')).toHaveCount(0)
    expect(server.transactions.filter(({ note }) => note === 'Nasi goreng')).toHaveLength(1)
    await expect(panel(phone)).toContainText('Lewat dari jatah hari ini')
    await expect(panel(phone)).toContainText('Rp10.667') // 59.333 - 50.000 - 20.000
  })

  await test.step('kategori diganti nama dan diberi batas, jatahnya ikut bertambah', async () => {
    await openTab(phone, 'Anggaran')
    await phone.getByRole('button', { name: /^Hiburan/ }).click()
    await phone.getByLabel('Nama').fill('Jalan-jalan')
    await phone.getByLabel('Batas per bulan').fill('200rb')
    await phone.getByRole('button', { name: 'Simpan' }).click()
    await expect(phone.getByRole('button', { name: /^Jalan-jalan/ })).toContainText('sisa Rp200.000')
    await openTab(phone, 'Hari ini')
    // (2.010.000 - 30.000) dibagi 30 = 66.000, dikurangi 70.000.
    await expect(panel(phone)).toContainText('Rp4.000')
  })

  await test.step('31 Desember: beli laptop, anggarannya lewat', async () => {
    await openAt(phone, '2026-12-31T12:00:00')
    await expect(panel(phone)).toContainText('Rp76.400') // (2.010.000 - 100.000) dibagi 25 hari
    await record(phone, 'laptop 2,5jt bca')
    await expect(panel(phone)).toContainText('Anggaran sampai gajian sudah lewat')
    await expect(panel(phone)).toContainText('Rp590.000') // 2.600.000 - 2.010.000
    await expect(panel(phone)).toContainText('25 Jan')
  })

  await test.step('1 Januari: tahun berganti, periodenya belum. Laporan memisahkan bulannya', async () => {
    await openAt(phone, '2027-01-01T09:00:00')
    await expect(panel(phone)).toContainText('Rp590.000')
    await openTab(phone, 'Laporan')
    await expect(panel(phone)).toContainText('Januari 2027')
    await expect(phone.getByText('Belum ada uang masuk atau keluar di bulan ini.')).toBeVisible()
    await phone.getByRole('button', { name: 'Bulan sebelumnya' }).click()
    // Kos 1.200.000 + kopi 30.000 + bensin 50.000 + nasi 20.000 + laptop 2.500.000.
    await expect(panel(phone)).toContainText('Rp3.800.000')
    await expect(panel(phone)).toContainText('Masuk Rp5.000.000, sisa Rp1.200.000')
    await phone.getByRole('link', { name: /Makan & minum/ }).click()
    await expect(phone.getByText('2 transaksi', { exact: true })).toBeVisible()
    await openTab(phone, 'Hari ini')
  })

  await test.step('25 Januari: gajian lagi, jatahnya mulai dari awal', async () => {
    await openAt(phone, '2027-01-25T07:00:00')
    await expect(panel(phone)).toContainText('Rp64.838') // 2.010.000 dibagi 31 hari
    await expect(total(phone)).toContainText('Rp3.100.000') // 1.900.000 + 5.000.000 - 3.800.000
  })

  await test.step('ekspor CSV: jumlahnya sama dengan yang di layar', async () => {
    await phone.getByRole('link', { name: 'Pengaturan' }).click()
    const [file] = await Promise.all([
      phone.waitForEvent('download'),
      phone.getByRole('button', { name: 'Ekspor transaksi ke CSV' }).click(),
    ])
    const rows = readFileSync(await file.path(), 'utf8').trimEnd().split('\r\n').slice(1).map((row) => row.split(','))
    const sum = (type: string) => rows.filter((row) => row[1] === type).reduce((all, row) => all + Number(row[2]), 0)
    expect(rows).toHaveLength(7)
    expect([sum('Pemasukan'), sum('Pengeluaran'), sum('Transfer')]).toEqual([5_000_000, 3_800_000, 500_000])
  })

  await test.step('sesi berakhir: masuk lagi, tidak ada yang hilang', async () => {
    await phone.evaluate(() => {
      const session = JSON.parse(localStorage.getItem('nest-session')!)
      localStorage.setItem('nest-session', JSON.stringify({ ...session, expires_at: 1 }))
    })
    // Selain permintaan yang sengaja diputus, tidak ada kesalahan apa pun selama sebulan pemakaian.
    expect(problems.filter((problem) => !problem.startsWith('Failed to load resource'))).toEqual([])
    await phone.reload()
    await expect(phone.getByRole('alert')).toContainText('Sesimu berakhir')
    await phone.getByRole('button', { name: 'Masuk dengan Google' }).click()
    await expect(panel(phone)).toContainText('Rp64.838')
    await expect(total(phone)).toContainText('Rp3.100.000')
  })

  await laptopContext.close()
})
