import { defineConfig, devices } from '@playwright/test'
import { SERVER_URL } from './e2e/fakeServer'

const port = 4173
export const outDir = 'dist-e2e'

const devicePort = 4174
/** Tanpa server dan di alamat /nest/, persis seperti yang ditayangkan untuk umum. */
export const DEVICE_URL = `http://localhost:${devicePort}/nest/`
const deviceBuild = '--outDir dist-e2e-perangkat --base=/nest/'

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
    // Tersimpannya aplikasi di perangkat diuji sendiri di pwa.e2e.ts.
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'HP', use: { ...devices['Pixel 7'], channel: 'chrome', viewport: { width: 390, height: 844 } } },
    { name: 'laptop', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    {
      command: `npx vite build --outDir ${outDir} && npx vite preview --outDir ${outDir} --port ${port} --strictPort`,
      port,
      // Alamat ini tidak ada. Semua permintaannya dijawab oleh e2e/fakeServer.ts.
      env: { VITE_SUPABASE_URL: SERVER_URL, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_tes' },
    },
    {
      // --bypass-lock: dua pratinjau sekaligus memang disengaja.
      command: `npx vite build ${deviceBuild} && npx vite preview ${deviceBuild} --port ${devicePort} --strictPort --bypass-lock`,
      port: devicePort,
      // Dikosongkan supaya .env.local di laptop tidak ikut dipakai.
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
    },
  ],
})
