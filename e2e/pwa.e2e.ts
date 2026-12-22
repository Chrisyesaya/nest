import { expect, test } from '@playwright/test'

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
