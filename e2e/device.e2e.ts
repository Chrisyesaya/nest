import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { chromium, expect, type Page, test } from '@playwright/test'
import { DEVICE_URL } from '../playwright.config'
import { startAt } from './date'
import { collectProblems } from './problems'

// Nest tanpa akun: datanya hanya ada di browser.
test.use({ baseURL: DEVICE_URL })

test.beforeEach(async ({ context }) => startAt(context, '2026-12-22T10:00:00+07:00'))

const panel = (page: Page) => page.locator('[data-panel]')

/** Mengisi formulir awal: Rp1.000.000 di Tunai, batas makan Rp3.100.000, gajian hari ini. */
async function start(page: Page) {
  await page.goto('.')
  await page.getByRole('button', { name: 'Mulai pakai' }).click()
  await page.getByLabel('Saldo Tunai').fill('1jt')
  await page.getByLabel('Tiap tanggal').selectOption('22')
  await page.getByLabel('Makan & minum').fill('3,1jt')
  await page.getByRole('button', { name: 'Mulai pakai Nest' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hari ini')
}

async function record(page: Page, sentence: string) {
  await page.getByRole('button', { name: 'Catat', exact: true }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill(sentence)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
}

async function saveBackup(page: Page, button = 'Cadangkan ke berkas') {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: button }).click()])
  return { name: file.suggestedFilename(), path: await file.path() }
}

async function check(page: Page, name: string) {
  await page.waitForTimeout(600)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]!.html.slice(0, 160)}`), name).toEqual([])
}

test('dari halaman pertama sampai tahu jatahnya, dan tetap ada setelah dibuka lagi', async ({ page, context }) => {
  const problems = collectProblems(page)
  const elsewhere: string[] = []
  context.on('request', (request) => {
    if (!/^(blob|data):/.test(request.url()) && new URL(request.url()).origin !== new URL(DEVICE_URL).origin) {
      elsewhere.push(request.url())
    }
  })
  await start(page)
  // 31 hari dari 22 Desember sampai 21 Januari.
  await expect(panel(page)).toContainText('Rp100.000')
  await record(page, 'kopi 25rb')
  await expect(panel(page)).toContainText('Rp75.000')

  await page.close()
  const later = await context.newPage()
  await later.goto('./')
  await expect(panel(later)).toContainText('Rp75.000')
  await expect(later.getByText('Mode demo.')).toHaveCount(0)
  expect(elsewhere, 'tidak ada yang dikirim ke tempat lain').toEqual([])
  expect(problems).toEqual([])
})

test('demo terpisah dari data sendiri, dan ada jalan bolak-balik', async ({ page }) => {
  await start(page)
  await page.goto('demo')
  await expect(panel(page)).toContainText('Rp308.333')
  await record(page, 'sepatu 40rb')
  await page.getByRole('link', { name: 'Pakai untuk uangmu sendiri' }).click()
  await expect(panel(page)).toContainText('Rp100.000')
  await expect(page.getByRole('main')).not.toContainText('Sepatu')
})

test('halaman pertama punya jalan ke contoh, dan formulirnya bisa ditinggalkan', async ({ page }) => {
  await page.goto('.')
  await page.getByRole('button', { name: 'Mulai pakai' }).click()
  await page.getByRole('button', { name: 'Kembali' }).click()
  await page.getByRole('link', { name: 'Lihat contohnya dulu' }).click()
  await expect(page).toHaveURL(/\/nest\/demo$/)
  await expect(page.getByText('Mode demo.')).toBeVisible()
})

test('dua tab yang menyimpan bergantian tidak saling menimpa', async ({ page, context }) => {
  await start(page)
  const other = await context.newPage()
  await other.goto('./')
  await record(page, 'kopi 25rb')
  await expect(panel(other)).toContainText('Rp75.000')
  await record(other, 'roti 15rb')
  await expect(panel(page)).toContainText('Rp60.000')
  await expect(page.getByRole('main')).toContainText('Kopi')
  await expect(page.getByRole('main')).toContainText('Roti')
})

test('cadangan bisa dipindah ke perangkat lain', async ({ page, browser }) => {
  await start(page)
  await record(page, 'kopi 25rb')
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  await expect(page.getByRole('button', { name: /Cadangkan ke berkas/ })).toContainText('Belum pernah')
  const backup = await saveBackup(page)
  expect(backup.name).toBe('nest-cadangan-2026-12-22.json')
  await expect(page.getByRole('button', { name: /Cadangkan ke berkas/ })).toContainText('Terakhir 22 Des 2026')

  const elsewhere = await browser.newContext({ baseURL: DEVICE_URL, serviceWorkers: 'block' })
  const phone = await elsewhere.newPage()
  await startAt(phone, '2026-12-22T18:00:00+07:00')
  await phone.goto('.')
  await phone.getByRole('button', { name: 'Pulihkan cadangan' }).click()
  await phone.getByLabel('Pilih berkas').setInputFiles(backup.path)
  await expect(phone.getByText('Cadangan dari 22 Des 2026 berisi 1 akun dan 1 transaksi.')).toBeVisible()
  await phone.getByRole('button', { name: 'Pulihkan', exact: true }).click()
  await expect(panel(phone)).toContainText('Rp75.000')
  await phone.reload()
  await expect(panel(phone)).toContainText('Rp75.000')
  await elsewhere.close()
})

test('memulihkan mengganti data yang ada, dan bisa diurungkan', async ({ page }) => {
  await start(page)
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  const backup = await saveBackup(page)
  await record(page, 'kopi 25rb')
  await page.getByRole('button', { name: 'Pulihkan dari cadangan' }).click()

  // Berkas yang salah ditolak tanpa mengubah apa pun.
  await page.getByLabel('Pilih berkas').setInputFiles({ name: 'foto.json', mimeType: 'application/json', buffer: Buffer.from('bukan') })
  await expect(page.getByRole('alert').filter({ hasText: 'bukan cadangan Nest' })).toBeVisible()
  const broken = readFileSync(backup.path, 'utf8').replace('"payday":22', '"payday":99')
  await page.getByLabel('Pilih berkas lain').setInputFiles({ name: 'rusak.json', mimeType: 'application/json', buffer: Buffer.from(broken) })
  await expect(page.getByRole('alert').filter({ hasText: 'rusak' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pulihkan', exact: true })).toHaveCount(0)

  await page.getByLabel('Pilih berkas lain').setInputFiles(backup.path)
  await expect(page.getByText('akan diganti dengan isinya')).toBeVisible()
  await check(page, 'Pulihkan cadangan')
  await page.getByRole('button', { name: 'Pulihkan', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(panel(page)).toContainText('Rp1.000.000')
  await page.getByRole('button', { name: 'Urungkan' }).click()
  await expect(panel(page)).toContainText('Rp975.000')
})

test('diingatkan mencadangkan setelah dua minggu, dan berhenti setelah dicadangkan', async ({ page }) => {
  await start(page)
  const reminder = page.getByText('Catatanmu baru ada di perangkat ini.')
  await startAt(page, '2027-01-04T10:00:00+07:00')
  await page.reload()
  await expect(panel(page)).toBeVisible()
  await expect(reminder).toHaveCount(0)

  await startAt(page, '2027-01-05T10:00:00+07:00')
  await page.reload()
  await expect(reminder).toBeVisible()
  await check(page, 'Hari ini dengan pengingat')
  await saveBackup(page, 'Cadangkan')
  await expect(reminder).toHaveCount(0)
  await page.reload()
  await expect(panel(page)).toBeVisible()
  await expect(reminder).toHaveCount(0)
})

test.describe('browser yang menghapus data situs setelah seminggu', () => {
  // Bukan Safari sungguhan. Yang diuji hanya apa yang dilakukan Nest di sana.
  test.beforeEach(async ({ context }) => {
    await context.addInitScript(() => Object.defineProperty(navigator, 'vendor', { value: 'Apple Computer, Inc.' }))
  })

  test('disuruh memasang dulu, dan diingatkan sebelum datanya sempat dihapus', async ({ page }) => {
    await page.goto('.')
    await expect(page.getByText('Pasang Nest dulu')).toBeVisible()
    await check(page, 'Halaman pertama di Safari')
    await start(page)
    const reminder = page.getByText('Catatanmu baru ada di perangkat ini.')
    await page.getByRole('link', { name: 'Pengaturan' }).click()
    await expect(page.getByText('ikut dihapus kalau Nest seminggu tidak dibuka')).toBeVisible()
    await expect(reminder).toHaveCount(0)
    await startAt(page, '2026-12-25T10:00:00+07:00')
    await page.reload()
    await expect(reminder).toBeVisible()
  })

  test('yang sudah dipasang ke layar utama tidak diperingatkan', async ({ page }) => {
    await page.addInitScript(() => {
      const { matchMedia } = window
      window.matchMedia = (query) =>
        query.includes('standalone') ? ({ matches: true } as MediaQueryList) : matchMedia.call(window, query)
    })
    await page.goto('.')
    await expect(page.getByRole('button', { name: 'Mulai pakai' })).toBeVisible()
    await expect(page.getByText('Pasang Nest dulu')).toHaveCount(0)
  })
})

test('hapus semua data kembali ke halaman pertama, juga di tab lain', async ({ page, context }) => {
  await start(page)
  const other = await context.newPage()
  await other.goto('./')
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  await check(page, 'Pengaturan')
  await page.getByRole('button', { name: 'Hapus semua data' }).click()
  await expect(page.getByText('akan hilang dari perangkat ini.')).toBeVisible()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Hapus semua data' }).click()
  await dialog.getByRole('button', { name: 'Ya, hapus' }).click()
  for (const tab of [page, other]) {
    await expect(tab.getByRole('button', { name: 'Mulai pakai' })).toBeVisible()
    await expect(tab).toHaveURL(DEVICE_URL)
  }
  await check(page, 'Halaman pertama')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Mulai pakai' })).toBeVisible()
})

test('perangkat yang gagal menyimpan diberi tahu, dan isiannya tetap ada', async ({ page }) => {
  await start(page)
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('penuh', 'QuotaExceededError')
    }
  })
  await page.getByRole('button', { name: 'Catat', exact: true }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill('kopi 25rb')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Penyimpanan perangkat ini penuh' })).toBeVisible()
  await expect(page.getByLabel('Ketik transaksi dalam satu kalimat')).toHaveValue('kopi 25rb')
  await expect(panel(page)).toContainText('Rp100.000')
})

test('browser yang menolak penyimpanan dijelaskan', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('ditolak', 'SecurityError')
    }
  })
  await page.goto('.')
  await expect(page.getByRole('alert')).toContainText('tidak mengizinkan Nest menyimpan data')
})

test('tetap ada setelah seluruh browser dimatikan', async ({}, info) => {
  const open = async () => {
    const context = await chromium.launchPersistentContext(info.outputPath('profil'), {
      channel: 'chrome',
      baseURL: DEVICE_URL,
      locale: 'id-ID',
      timezoneId: 'Asia/Jakarta',
    })
    await startAt(context, '2026-12-22T10:00:00+07:00')
    return { context, page: await context.newPage() }
  }
  const first = await open()
  await start(first.page)
  await record(first.page, 'kopi 25rb')
  await first.context.close()

  const again = await open()
  await again.page.goto('.')
  await expect(panel(again.page)).toContainText('Rp75.000')
  await again.context.close()
})

test('pemulihan yang gagal di tengah tidak menyentuh data lama', async ({ page }) => {
  await start(page)
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  const backup = await saveBackup(page)
  await record(page, 'kopi 25rb')
  await page.evaluate(() => {
    const { put } = IDBObjectStore.prototype
    // Tertulis, lalu transaksinya batal sebelum selesai, seperti saat perangkatnya mati.
    IDBObjectStore.prototype.put = function (...parts) {
      const request = put.apply(this, parts)
      request.onsuccess = () => this.transaction.abort()
      return request
    }
  })
  await page.getByRole('button', { name: 'Pulihkan dari cadangan' }).click()
  await page.getByLabel('Pilih berkas').setInputFiles(backup.path)
  await page.getByRole('button', { name: 'Pulihkan', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'gagal menyimpan' })).toBeVisible()
  await page.goto('.')
  await expect(panel(page)).toContainText('Rp75.000')
})

test('data yang rusak tidak dihitung, bisa diunduh, dan diganti dengan cadangan', async ({ page }) => {
  await start(page)
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  const backup = await saveBackup(page)
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const opening = indexedDB.open('nest')
        opening.onsuccess = () => {
          const transaction = opening.result.transaction('nest', 'readwrite')
          const store = transaction.objectStore('nest')
          const reading = store.get('data')
          reading.onsuccess = () => {
            reading.result.data.accounts[0].openingBalance = Number.NaN
            store.put(reading.result, 'data')
          }
          transaction.oncomplete = () => resolve()
        }
      }),
  )
  await page.goto('.')
  await expect(page.getByRole('alert')).toContainText('Isi datamu rusak')
  await check(page, 'Data rusak')
  expect(readFileSync((await saveBackup(page, 'Unduh data yang rusak')).path, 'utf8')).toContain('"Tunai"')
  await page.getByRole('button', { name: 'Pulihkan cadangan' }).click()
  await page.getByLabel('Pilih berkas').setInputFiles(backup.path)
  await page.getByRole('button', { name: 'Pulihkan', exact: true }).click()
  await expect(panel(page)).toContainText('Rp100.000')
  await page.reload()
  await expect(panel(page)).toContainText('Rp100.000')
})

test.describe('tanpa internet', () => {
  test.use({ serviceWorkers: 'allow' })

  test('tetap bisa dibuka dan mencatat, lalu datanya tetap ada', async ({ page, context }) => {
    await start(page)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await context.setOffline(true)
    await page.goto('anggaran')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anggaran')
    await record(page, 'kopi 25rb')
    await page.goto('.')
    await expect(panel(page)).toContainText('Rp75.000')
  })
})
