import { Failure } from '../failure'
import type { NestData } from '../finance/types'

/** Yang tersimpan di perangkat, dalam satu catatan supaya tidak pernah tersimpan setengah. */
export type Saved = {
  data: NestData
  /** Kapan terakhir diunduh sebagai cadangan. */
  backedUpAt: string | null
  /** Perubahan pertama yang belum ada di cadangan. */
  unsavedSince: string | null
}

const NAME = 'nest'
const KEY = 'data'
const REFUSED = 'Browser ini tidak mengizinkan Nest menyimpan data. Coba di luar jendela penyamaran.'

let database: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(NAME)
    request.onsuccess = () => {
      const opened = request.result
      // Browser bisa menutupnya sendiri, misalnya saat datanya dihapus lewat setelan. Yang berikutnya membuka lagi.
      opened.onclose = () => (database = null)
      opened.onversionchange = () => {
        opened.close()
        database = null
      }
      resolve(opened)
    }
    request.onerror = () => reject(request.error)
  }).catch(() => {
    database = null
    throw new Failure(REFUSED)
  })
  return database
}

export async function readSaved(): Promise<Saved | null> {
  const opened = await open()
  return new Promise((resolve, reject) => {
    const request = opened.transaction(NAME).objectStore(NAME).get(KEY)
    request.onsuccess = () => resolve(request.result ?? null)
    request.onerror = () => reject(toFailure(request.error))
  })
}

/**
 * Membaca lalu menulis dalam satu transaksi, jadi dua tab yang menyimpan bersamaan tidak saling menimpa.
 * Selesai setelah benar-benar tertulis. Kalau [change] gagal, tidak ada yang berubah.
 */
export async function updateSaved(change: (saved: Saved | null) => Saved | null): Promise<Saved | null> {
  const opened = await open()
  const next = await new Promise<Saved | null>((resolve, reject) => {
    const transaction = opened.transaction(NAME, 'readwrite', { durability: 'strict' })
    const store = transaction.objectStore(NAME)
    let result: Saved | null = null
    let problem: unknown = null
    const request = store.get(KEY)
    request.onsuccess = () => {
      try {
        result = change(request.result ?? null)
        if (result) store.put(result, KEY)
        else store.delete(KEY)
      } catch (failure) {
        problem = failure
        transaction.abort()
      }
    }
    transaction.oncomplete = () => resolve(result)
    transaction.onabort = () => reject(problem instanceof Failure ? problem : toFailure(problem ?? transaction.error))
  })
  getChannel().postMessage(null)
  return next
}

/** Dipanggil saat tab lain menyimpan sesuatu. */
export function onSavedElsewhere(listener: () => void): () => void {
  getChannel().addEventListener('message', listener)
  return () => getChannel().removeEventListener('message', listener)
}

/** Meminta browser tidak membuang data ini sendiri saat penyimpanannya penuh. Boleh ditolak. */
export function askToKeep(): void {
  navigator.storage?.persist?.().catch(() => {})
}

/**
 * Safari, dan semua browser di iPhone, menghapus data situs yang seminggu tidak dibuka. Yang dipasang ke
 * layar utama tidak ikut dihapus: https://webkit.org/tracking-prevention/
 */
export const isWipedWhenUnused = (): boolean =>
  navigator.vendor.startsWith('Apple') && !matchMedia('(display-mode: standalone)').matches

let channel: BroadcastChannel | null = null
const getChannel = () => (channel ??= new BroadcastChannel(NAME))

function toFailure(error: unknown): Failure {
  return new Failure(
    error instanceof DOMException && error.name === 'QuotaExceededError'
      ? 'Penyimpanan perangkat ini penuh. Kosongkan sedikit, lalu coba lagi.'
      : 'Perangkat ini gagal menyimpan. Coba lagi.',
  )
}
