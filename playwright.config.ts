import { defineConfig, devices } from '@playwright/test'

const port = 4173
const outDir = 'dist-e2e'

/** Alur utama di browser sungguhan, dengan hasil build yang sama seperti yang dirilis. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    // Memakai Chrome yang sudah terpasang, jadi tidak perlu mengunduh browser lain.
    channel: 'chrome',
    baseURL: `http://localhost:${port}`,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'HP', use: { ...devices['Pixel 7'], channel: 'chrome', viewport: { width: 390, height: 844 } } },
    { name: 'laptop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npx vite build --outDir ${outDir} && npx vite preview --outDir ${outDir} --port ${port} --strictPort`,
    port,
  },
})
