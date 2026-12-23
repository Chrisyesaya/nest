import { expect, type Page, test } from '@playwright/test'
import { collectProblems } from './problems'

/**
 * Meniru terjemahan otomatis Chrome, yang ditawarkan di HP berbahasa lain: tiap teks diganti elemen
 * <font> berisi teks baru, dan yang asli dilepas dari halaman. Teks yang muncul belakangan ikut diganti.
 */
const translate = (page: Page) =>
  page.evaluate(() => {
    const swap = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      const texts: Text[] = []
      while (walker.nextNode()) texts.push(walker.currentNode as Text)
      for (const text of texts) {
        if (!text.data.trim() || text.parentElement!.closest('font, script, style, option')) continue
        const font = document.createElement('font')
        font.textContent = text.data
        text.replaceWith(font)
      }
    }
    swap()
    setInterval(swap, 50)
  })

/** Semua yang terbaca di layar utama setelah beberapa tindakan di halaman yang sama. */
async function useEveryScreen(page: Page, isTranslated: boolean): Promise<string[]> {
  const seen: string[] = []
  const open = async (path: string) => {
    await page.goto(`/demo${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    if (isTranslated) await translate(page)
  }
  const look = async () => {
    // Menunggu angka besar berhenti bergerak.
    await page.waitForTimeout(900)
    seen.push((await page.getByRole('main').innerText()).replace(/\s+/g, ' '))
  }
  const record = async (sentence: string) => {
    await page.getByRole('button', { name: 'Catat' }).click()
    await page.getByLabel('Ketik transaksi dalam satu kalimat').fill(sentence)
    await page.getByRole('button', { name: 'Simpan' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await look()
  }

  await open('/anggaran')
  await record('kopi 325rb')
  await record('nonton 900rb')
  await open('/transaksi')
  await page.getByLabel('Cari transaksi').fill('kopi')
  await look()
  await page.getByLabel('Cari transaksi').fill('nasi')
  await look()
  await open('/laporan')
  await page.getByRole('button', { name: 'Bulan sebelumnya' }).click()
  await look()
  await open('')
  await record('bonus 100rb')
  await record('sepatu 5jt')
  await page.getByLabel('Pilih tanggal').press('ArrowLeft')
  await look()
  return seen
}

test('terjemahan otomatis browser tidak membekukan angka di layar mana pun', async ({ browser, baseURL, viewport }) => {
  test.setTimeout(90_000)
  const open = async (isTranslated: boolean) => {
    const page = await browser.newPage({ baseURL, viewport, locale: 'id-ID', timezoneId: 'Asia/Jakarta', serviceWorkers: 'block' })
    const problems = collectProblems(page)
    const seen = await useEveryScreen(page, isTranslated)
    expect(problems).toEqual([])
    await page.close()
    return seen
  }
  const [plain, translated] = await Promise.all([open(false), open(true)])
  expect(translated).toEqual(plain)
})
