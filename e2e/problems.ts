import type { Page } from '@playwright/test'

/** Error dan peringatan di konsol browser. Dipasang sebelum halamannya dibuka. */
export function collectProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    // Service worker memang diblokir untuk sebagian besar tes, lihat playwright.config.ts.
    if (message.text().includes('blocked by Playwright')) return
    if (['error', 'warning'].includes(message.type())) problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  return problems
}
