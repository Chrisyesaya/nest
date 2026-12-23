import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'
import { FakeServer, signIn } from './fakeServer'

/** Kontras, nama untuk pembaca layar, susunan judul, dan area tekan di semua layar dan sheet. */
async function check(page: Page, name: string) {
  // Warna yang sedang memudar bukan warna akhirnya.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))))
  await page.waitForTimeout(500)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]!.html.slice(0, 160)}`), name).toEqual([])
}

const openTab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name }).click()
const close = async (page: Page) => {
  await page.getByRole('button', { name: 'Tutup' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

test('semua layar dan sheet di demo', async ({ page }) => {
  // Belasan layar diperiksa satu per satu, jadi lebih lama dari tes lain.
  test.slow()
  await page.goto('/demo')
  await check(page, 'Hari ini')
  await page.getByRole('button', { name: 'Catat' }).click()
  await check(page, 'Catat')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await check(page, 'Catat yang belum lengkap')
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill('sepatu 9jt')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await check(page, 'Hari ini yang anggarannya lewat, dengan kabar')

  await openTab(page, 'Transaksi')
  await page.getByLabel('Cari transaksi').fill('kopi')
  await check(page, 'Transaksi')
  await page.getByRole('button', { name: /^Kopi/ }).first().click()
  await check(page, 'Ubah transaksi')
  await close(page)

  await openTab(page, 'Anggaran')
  await check(page, 'Anggaran')
  await page.getByRole('button', { name: /^Makan/ }).click()
  await page.getByRole('button', { name: 'Hapus kategori' }).click()
  await check(page, 'Hapus kategori')
  await close(page)

  await openTab(page, 'Laporan')
  await check(page, 'Laporan')
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  await check(page, 'Pengaturan')
  await page.getByRole('button', { name: /^BCA/ }).click()
  await check(page, 'Ubah akun')
})

test('masuk, isian pertama, dan gagal memuat', async ({ page }) => {
  const server = new FakeServer()
  await server.attach(page)
  await page.goto('/?error=access_denied')
  await expect(page.getByRole('alert')).not.toBeEmpty()
  await check(page, 'Masuk, dengan pesan gagal')

  Object.assign(server, { payday: null, accounts: [], categories: [] })
  await signIn(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Mulai pakai Nest' }).click()
  await check(page, 'Mulai, dengan pesan salah')

  server.trouble = 'broken'
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Datamu belum bisa dibuka')
  await check(page, 'Gagal memuat')
})
