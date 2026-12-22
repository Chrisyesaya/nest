import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import vercel from './vercel.json' with { type: 'json' }

export default defineConfig(({ mode }) => {
  const key = loadEnv(mode, process.cwd()).VITE_SUPABASE_PUBLISHABLE_KEY
  if (key && !key.startsWith('sb_publishable_')) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY harus berawalan sb_publishable_. Secret key tidak boleh masuk ke Nest.')
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Versi baru dipakai setelah semua jendela Nest ditutup, jadi layar yang sedang dibuka tidak pernah berganti di tengah jalan.
        registerType: 'prompt',
        injectRegister: 'script-defer',
        manifest: {
          name: 'Nest',
          short_name: 'Nest',
          description: 'Lihat berapa uang yang masih aman dipakai hari ini.',
          lang: 'id',
          start_url: '/',
          display: 'standalone',
          theme_color: '#0c4a46',
          background_color: '#0c4a46',
          icons: [
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Hanya kerangka aplikasinya yang disimpan. Data keuangan tidak pernah masuk ke sini.
          globPatterns: ['**/*.{js,css,html,svg,woff2}'],
          globIgnores: ['**/*vietnamese*', '**/*cyrillic*'],
        },
      }),
    ],
    // Font kecil tidak disisipkan ke CSS, karena header keamanannya menolak font selain dari berkas sendiri.
    build: { assetsInlineLimit: 0 },
    // Header keamanan yang sama dengan di Vercel, supaya ikut diuji sebelum dirilis.
    preview: { headers: Object.fromEntries(vercel.headers[0]!.headers.map(({ key, value }) => [key, value])) },
  }
})
