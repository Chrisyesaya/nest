import { appendFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { outDir } from '../playwright.config'

test.use({ serviceWorkers: 'allow' })

test('memenuhi syarat Chrome untuk dipasang di HP', async ({ page }) => {
  await page.goto('/demo')
  await page.evaluate(() => navigator.serviceWorker.ready)
  const chrome = await page.context().newCDPSession(page)
  const { installabilityErrors } = await chrome.send('Page.getInstallabilityErrors')
  // Playwright selalu memakai jendela penyamaran, dan Chrome memang tidak memasang aplikasi dari sana.
  expect(installabilityErrors.filter(({ errorId }) => errorId !== 'in-incognito')).toEqual([])
})

test('demo tetap terbuka dan bisa dipakai tanpa internet', async ({ page, context }) => {
  await page.goto('/demo')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.goto('/demo/anggaran')
  await page.getByRole('button', { name: 'Catat' }).click()
  await page.getByLabel('Ketik transaksi dalam satu kalimat').fill('kopi 25rb')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByRole('status')).toContainText('Kopi Rp25.000 dicatat')
})

test('versi baru dikabarkan, dan baru dipakai setelah disetujui', async ({ page }) => {
  await page.goto('/demo')
  await page.evaluate(() => navigator.serviceWorker.ready)
  // Setelah dimuat ulang, halamannya dijalankan oleh versi yang tersimpan di perangkat.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hari ini')
  await expect(page.getByText('Nest versi baru sudah siap.')).toHaveCount(0)

  appendFileSync(`${outDir}/sw.js`, `// rilis berikutnya ${Date.now()}\n`)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByText('Nest versi baru sudah siap.')).toBeVisible()
  const isWaiting = () => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting))
  expect(await isWaiting()).toBe(true)

  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Muat ulang' }).click()])
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hari ini')
  expect(await isWaiting()).toBe(false)
  await expect(page.getByText('Nest versi baru sudah siap.')).toHaveCount(0)
})
