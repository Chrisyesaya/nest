import { registerSW } from 'virtual:pwa-register'

let isWaiting = false
const listeners = new Set<() => void>()

const activate = registerSW({
  onNeedRefresh() {
    isWaiting = true
    for (const listener of listeners) listener()
  },
  onRegisteredSW(_, registration) {
    // Browser hanya memeriksa versi baru saat halamannya dimuat, padahal tabnya bisa terbuka berhari-hari.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => {})
    })
  },
})

/**
 * Versi baru yang sudah terunduh. Dibiarkan menunggu sampai semua jendela Nest ditutup, supaya layar yang
 * sedang dipakai tidak berganti di tengah jalan. Memuat ulang saja tidak cukup untuk memakainya.
 */
export const newVersion = {
  isWaiting: () => isWaiting,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
  activate: () => activate(true),
}
