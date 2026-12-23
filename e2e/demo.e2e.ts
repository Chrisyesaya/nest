import { expect, type Page, test } from '@playwright/test'
import { collectProblems } from './problems'

test.beforeEach(async ({ page }) => {
  // Mulai dari tanggal yang sama supaya angka data contohnya tetap. Jamnya tetap berjalan, jadi animasinya ikut diuji.
  await page.clock.install({ time: new Date('2026-12-22T10:00:00+07:00') })
  await page.goto('/demo')
})

const panel = (page: Page) => page.locator('[data-panel]')
const openTab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Utama' }).getByRole('link', { name }).click()

async function record(page: Page, sentence: string) {
  await page.getByRole('button', { name: 'Catat' }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill(sentence)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
}

test('satu kalimat langsung mengubah jatah, dan bisa diurungkan', async ({ page }) => {
  await expect(panel(page)).toContainText('Rp308.333')
  await record(page, 'kopi 25rb gopay')
  await expect(panel(page)).toContainText('Rp283.333')
  await expect(page.getByRole('status')).toContainText('Kopi Rp25.000 dicatat')

  await page.getByRole('button', { name: 'Urungkan' }).click()
  await expect(panel(page)).toContainText('Rp308.333')
})

test('mencatat bisa selesai dengan keyboard saja', async ({ page }) => {
  await page.getByRole('button', { name: 'Catat' }).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.type('bensin 30rb kemarin')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Catat' })).toBeFocused()
  await expect(page.getByRole('main')).toContainText('Bensin')
})

test('tanpa nominal belum bisa disimpan', async ({ page }) => {
  await page.getByRole('button', { name: 'Catat' }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill('kopi')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Isi nominalnya, misalnya 25000.')).toBeVisible()
  await expect(page.getByLabel('Nominal')).toBeFocused()
})

test('menekan Simpan dua kali tetap satu transaksi', async ({ page }) => {
  await page.getByRole('button', { name: 'Catat' }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill('sepatu 40rb bca')
  await page.getByRole('button', { name: 'Simpan' }).dblclick()
  await openTab(page, 'Transaksi')
  await page.getByLabel('Cari transaksi').fill('sepatu')
  await expect(page.getByText('1 transaksi', { exact: true })).toBeVisible()
})

test('transfer tidak mengubah total saldo dan jatah', async ({ page }) => {
  const total = page.locator('dl', { hasText: 'Total saldo' })
  const before = await total.innerText()
  await record(page, 'transfer 500rb bca ke gopay')
  await expect(page.getByRole('main')).toContainText('BCA ke GoPay')
  expect(await total.innerText()).toBe(before)
  await expect(panel(page)).toContainText('Rp308.333')
})

test('transaksi bisa diubah, dihapus, lalu dikembalikan', async ({ page }) => {
  await record(page, 'payung 40rb')
  await openTab(page, 'Transaksi')
  await page.getByRole('button', { name: /Payung/ }).click()
  await page.getByLabel('Nominal').fill('45rb')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('button', { name: /Payung/ })).toContainText('Rp45.000')

  await page.getByRole('button', { name: /Payung/ }).click()
  await page.getByRole('button', { name: 'Hapus transaksi' }).click()
  await expect(page.getByRole('button', { name: /Payung/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Urungkan' }).click()
  await expect(page.getByRole('button', { name: /Payung/ })).toContainText('Rp45.000')
})

test('nominal yang sudah terisi diganti, bukan disambung', async ({ page }) => {
  await page.getByRole('button', { name: /^Bensin/ }).first().click()
  const amount = page.getByLabel('Nominal')
  await amount.click()
  await page.keyboard.type('45rb')
  await expect(amount).toHaveValue('45rb')

  await page.getByLabel('Kategori').focus()
  await expect(amount).toHaveValue('Rp45.000')
  await page.keyboard.press('Shift+Tab')
  await expect(amount).toBeFocused()
  await page.keyboard.type('50rb')
  await expect(amount).toHaveValue('50rb')
})

test('nominal yang sedang diketik langsung terbaca rupiahnya, tanpa mengubah yang diketik', async ({ page }) => {
  await page.getByRole('button', { name: 'Catat' }).click()
  const amount = page.getByLabel('Nominal')
  await amount.click()
  for (const [text, reading] of [['1500000', 'Rp1.500.000'], ['1,5jt', 'Rp1.500.000'], ['150000', 'Rp150.000']] as const) {
    await amount.fill('')
    await amount.pressSequentially(text)
    await expect(amount).toHaveValue(text)
    await expect(page.getByRole('dialog').getByText(reading, { exact: true })).toBeVisible()
  }
  // Yang tidak terbaca tidak menampilkan angka apa pun.
  await amount.fill('1.5')
  await expect(page.getByRole('dialog').getByText(/^Rp/)).toHaveCount(0)
})

test('batas yang diturunkan membuat anggarannya lewat', async ({ page }) => {
  await openTab(page, 'Anggaran')
  await page.getByRole('button', { name: /^Hiburan/ }).click()
  await page.getByLabel('Batas per bulan').fill('50rb')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('button', { name: /^Hiburan/ })).toContainText('lewat')
})

test('laporan membuka transaksi dari satu kategori di bulan yang sama', async ({ page }) => {
  await openTab(page, 'Laporan')
  await page.getByRole('button', { name: 'Bulan sebelumnya' }).click()
  await page.getByRole('link', { name: /Transport/ }).click()
  await expect(page.getByLabel('Filter bulan')).toHaveValue('2026-11')
  await expect(page.getByLabel('Filter kategori')).toHaveValue('transport')
})

test('tiap alamat bisa dibuka langsung, dan alamat asing kembali ke awal', async ({ page }) => {
  for (const [path, title] of [['transaksi', 'Transaksi'], ['anggaran', 'Anggaran'], ['laporan', 'Laporan'], ['tidak-ada', 'Hari ini']]) {
    await page.goto(`/demo/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title!)
  }
})

test('halaman tidak bisa digeser ke samping dan konsolnya bersih', async ({ page }) => {
  const problems = collectProblems(page)
  await page.reload()
  for (const name of ['Transaksi', 'Anggaran', 'Laporan', 'Hari ini']) {
    await openTab(page, name)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, name).toBe(0)
  }
  expect(problems).toEqual([])
})

test('kategori baru dikenali dari namanya, dan menghapusnya menjelaskan akibatnya', async ({ page }) => {
  await openTab(page, 'Anggaran')
  await page.getByRole('button', { name: 'Tambah kategori' }).click()
  await page.getByLabel('Nama').fill('Kucing')
  await page.getByLabel('Batas per bulan').fill('200rb')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await record(page, 'pasir kucing 45rb')
  await expect(page.getByRole('button', { name: /^Kucing/ })).toContainText('sisa Rp155.000')

  await page.getByRole('button', { name: /^Kucing/ }).click()
  await page.getByRole('button', { name: 'Hapus kategori' }).click()
  await expect(page.getByText('1 transaksi di kategori ini akan menjadi tanpa kategori.')).toBeVisible()
  await page.getByRole('button', { name: 'Ya, hapus' }).click()
  await expect(page.getByRole('button', { name: /^Kucing/ })).toHaveCount(0)
  await openTab(page, 'Transaksi')
  await expect(page.getByRole('button', { name: /Pasir kucing/ })).toContainText('Tanpa kategori')
})

test('mengetik cepat di kolom cari tidak kehilangan huruf', async ({ page }) => {
  await openTab(page, 'Transaksi')
  const search = page.getByLabel('Cari transaksi')
  await search.focus()
  // Semua hurufnya datang sebelum layarnya sempat diperbarui, seperti di HP yang sibuk.
  await page.evaluate(() => {
    const input = document.activeElement as HTMLInputElement
    const type = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    for (const letter of 'nasi padang') {
      type.call(input, input.value + letter)
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: letter, inputType: 'insertText' }))
    }
  })
  await expect(search).toHaveValue('nasi padang')
  await expect(page.getByRole('button', { name: /^Nasi padang/ }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: /^Bakso/ })).toHaveCount(0)
  await expect(page).toHaveURL(/cari=nasi\+padang/)

  await page.getByRole('button', { name: 'Hapus filter' }).click()
  await expect(search).toHaveValue('')
  await expect(page.getByRole('button', { name: /^Bakso/ }).first()).toBeVisible()

  // Menekan tab yang sama lagi juga mengosongkan pencariannya.
  await search.pressSequentially('nasi')
  await expect(page.getByRole('button', { name: /^Bakso/ })).toHaveCount(0)
  await openTab(page, 'Transaksi')
  await expect(search).toHaveValue('')
  await expect(page.getByRole('button', { name: /^Bakso/ }).first()).toBeVisible()
})

test('data demo yang berantakan bisa dikembalikan', async ({ page }) => {
  await record(page, 'sepatu 900rb')
  await expect(panel(page)).toContainText('Lewat dari jatah hari ini')
  await page.getByRole('link', { name: 'Pengaturan' }).click()
  await page.getByRole('button', { name: 'Hapus semua data' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus semua data' }).click()
  await openTab(page, 'Hari ini')
  await expect(panel(page)).toContainText('Rp308.333')
})

test('sheet Catat naik dari bawah, bukan muncul begitu saja', async ({ page }) => {
  await expect(panel(page)).toContainText('Rp308.333')
  const firstTop = await page.evaluate(async () => {
    const button = [...document.querySelectorAll('button')].find(({ textContent }) => textContent === 'Catat')!
    button.click()
    await new Promise(requestAnimationFrame)
    return document.querySelector('dialog h2')!.getBoundingClientRect().top / innerHeight
  })
  expect(firstTop).toBeGreaterThan(0.9)
  await expect(page.getByLabel('Ketik transaksi dalam satu kalimat')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Catat', exact: true })).toBeInViewport()
})

test('tab bar tidak pernah tertutup isi halaman, termasuk di HP yang mendatar', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 })
  await expect(panel(page)).toContainText('Rp308.333')
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll('nav a')].filter((link) => {
      const { x, y, width, height } = link.getBoundingClientRect()
      return !link.contains(document.elementFromPoint(x + width / 2, y + height / 2))
    }).length,
  )
  expect(hidden).toBe(0)
})

test('keyboard HP tidak menutupi nominal dan tombol Simpan', async ({ page }) => {
  // Tanpa ini, keyboard Chrome Android menimpa sheet-nya dan ruang yang tersisa tidak ikut mengecil.
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /interactive-widget=resizes-content/)
  await page.getByRole('button', { name: 'Catat' }).click()
  // Yang tersisa di HP selebar 390 px selama keyboardnya terbuka.
  await page.setViewportSize({ width: 390, height: 440 })
  const sentence = page.getByLabel('Ketik transaksi dalam satu kalimat')
  await sentence.fill('kopi 25rb')
  for (const item of [sentence, page.getByLabel('Nominal'), page.getByRole('button', { name: 'Simpan' })]) {
    await expect(item).toBeInViewport({ ratio: 1 })
  }
})

test('huruf 200% tidak memotong nama atau membuat halaman bergeser', async ({ page }) => {
  for (const path of ['', '/transaksi', '/anggaran', '/laporan', '/pengaturan']) {
    await page.goto(`/demo${path}`)
    await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, path).toBe(0)
  }
  // Nama akun masih di /pengaturan.
  const name = page.getByText('GoPay', { exact: true })
  expect(await name.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
})
