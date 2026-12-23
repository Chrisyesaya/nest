import { expect, type Page, test } from '@playwright/test'
import { FakeServer, signIn, storedSession } from './fakeServer'
import { collectProblems } from './problems'

/** Sengaja dipakai dengan kasar: data rusak, isian aneh, dan tindakan di waktu yang salah. */

let server: FakeServer

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-22T10:00:00+07:00') })
  server = new FakeServer()
  await server.attach(page)
})

const panel = (page: Page) => page.locator('[data-panel]')

async function openForm(page: Page, sentence: string) {
  await page.getByRole('button', { name: 'Catat' }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill(sentence)
}

test.describe('sesi yang rusak di perangkat', () => {
  for (const [name, text] of [
    ['terpotong', '{"access_token":"abc'],
    ['bukan sesi', '{"halo":1}'],
    ['kosong', ''],
    ['bukan JSON', 'rusak'],
  ] as const) {
    test(`${name}: kembali ke halaman masuk, bukan macet`, async ({ page }) => {
      await page.goto('/favicon.svg')
      await page.evaluate((value) => localStorage.setItem('nest-session', value), text)
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible()
      await page.getByRole('button', { name: 'Masuk dengan Google' }).click()
      await expect(panel(page)).toContainText('Rp1.000.000')
      expect(JSON.parse((await storedSession(page))!)).toMatchObject({ access_token: 'token-tes' })
    })
  }
})

test.describe('sesudah masuk', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto('/')
    await expect(panel(page)).toContainText('Rp1.000.000')
  })

  test('mengubah isian selagi menyimpan: yang tersimpan yang terlihat saat tombolnya ditekan', async ({ page }) => {
    server.delayMs = 1_000
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await page.getByLabel('Ketik transaksi dalam satu kalimat').fill('kopi 99rb')
    await expect(page.getByText('Kopi Rp25.000 dicatat')).toBeVisible()
    expect(server.transactions.map(({ amount }) => amount)).toEqual([25_000])
    await expect(panel(page)).toContainText('Rp975.000')
  })

  test('sheet dibuka dan ditutup dengan cepat tetap bisa dipakai lagi', async ({ page }) => {
    const problems = collectProblems(page)
    for (let round = 0; round < 12; round++) {
      await page.getByRole('button', { name: 'Catat' }).click({ force: true })
      await page.waitForTimeout(30 * (round % 4))
      await page.keyboard.press('Escape')
    }
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(panel(page)).toContainText('Rp975.000')
    expect(server.transactions).toHaveLength(1)
    expect(problems).toEqual([])
  })

  test('Kembali ditekan dua kali lalu Catat langsung ditekan lagi: sheet-nya tetap terbuka', async ({ page }) => {
    await page.getByRole('button', { name: 'Catat' }).click()
    await page.keyboard.press('Escape')
    // Yang kedua ditangani browser tanpa bertanya, sama seperti tombol Kembali di Android.
    await page.keyboard.press('Escape')
    await openForm(page, 'teh 10rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(panel(page)).toContainText('Rp990.000')
  })

  test('nominal yang tidak masuk akal ditolak, bukan ditebak', async ({ page }) => {
    await openForm(page, 'kopi')
    const amount = page.getByLabel('Nominal')
    for (const text of ['-25rb', '0', '1e9', '99999999999999999999', '25.000,50', '1.250jt', '０５０００', 'dua puluh ribu', '25rb30rb']) {
      await amount.fill(text)
      await page.getByRole('button', { name: 'Simpan' }).click()
      await expect(page.getByText('Isi nominalnya, misalnya 25000.'), text).toBeVisible()
    }
    expect(server.transactions).toEqual([])
  })

  test('catatan dengan emoji, tag HTML, dan huruf Arab tampil apa adanya', async ({ page }) => {
    const notes = ['🍜 Ramen <b>pedas</b> & "teh"', '<img src=x onerror=alert(1)>', 'قهوة', `'; drop table transactions; --`]
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.message())
      void dialog.dismiss()
    })
    for (const note of notes) {
      await openForm(page, '')
      await page.getByLabel('Nominal').fill('10rb')
      await page.getByLabel('Catatan').fill(note)
      await page.getByRole('button', { name: 'Simpan' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page.getByRole('main').getByText(note, { exact: true })).toBeVisible()
    }
    expect(server.transactions.map(({ note }) => note)).toEqual(notes)
    expect(dialogs).toEqual([])
  })

  test('jawaban server yang bukan data tidak merusak yang sudah terlihat', async ({ page }) => {
    const answerWith = (body: string, status: number) =>
      page.route('**/rest/v1/**', (route) =>
        route.fulfill({ status, contentType: 'text/html', body, headers: { 'access-control-allow-origin': '*' } }),
      )
    // Misalnya halaman pemeliharaan, atau project gratis yang sedang dijeda.
    await answerWith('<h1>Project paused</h1>', 540)
    await page.clock.setSystemTime(new Date('2026-12-22T10:05:00+07:00'))
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
    await expect(page.getByText('Data di layar mungkin belum terbaru.')).toBeVisible()
    await expect(panel(page)).toContainText('Rp1.000.000')
    await expect(page.getByRole('main')).not.toContainText('Project paused')

    await page.reload()
    await expect(page.getByRole('alert')).toContainText('Datamu belum bisa dibuka')
    await page.unroute('**/rest/v1/**')
    await page.getByRole('button', { name: 'Coba lagi' }).click()
    await expect(panel(page)).toContainText('Rp1.000.000')
  })

  test('keluar selagi masih menyimpan tidak meninggalkan datanya di layar', async ({ page }) => {
    server.delayMs = 1_500
    await openForm(page, 'kopi 25rb')
    await page.getByRole('button', { name: 'Simpan' }).click()
    await page.getByRole('button', { name: 'Tutup' }).click()
    await page.getByRole('link', { name: 'Pengaturan' }).click()
    await page.getByRole('button', { name: 'Keluar' }).click()
    await expect(page.getByRole('button', { name: 'Masuk dengan Google' })).toBeVisible()
    await page.waitForTimeout(2_000)
    await expect(page.getByText('BCA')).toHaveCount(0)
    expect(await storedSession(page)).toBeNull()
  })
})
