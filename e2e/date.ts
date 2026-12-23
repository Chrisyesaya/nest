import type { BrowserContext, Page } from '@playwright/test'

/**
 * Menggeser tanggal halaman yang dibuka sesudah ini. Dipakai selain page.clock, yang ikut memalsukan jam
 * animasi: di laptop yang sibuk jam itu mendahului jam browser, dan sheet-nya tidak pernah selesai menutup.
 */
export async function startAt(target: Page | BrowserContext, time: string) {
  await target.addInitScript((offset) => {
    const Real = Object.getPrototypeOf(Date) === Function.prototype ? Date : Object.getPrototypeOf(Date)
    globalThis.Date = class extends Real {
      constructor(...parts: unknown[]) {
        if (parts.length === 0) super(Real.now() + offset)
        else super(...parts)
      }
      static now() {
        return Real.now() + offset
      }
    } as DateConstructor
  }, Date.parse(time) - Date.now())
}
