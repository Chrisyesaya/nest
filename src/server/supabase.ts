import { createClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL } from './config'

const TIMEOUT_MS = 15_000
const SESSION_KEY = 'nest-session'

/** Dibaca sebelum Supabase membuang sesi yang sudah tidak berlaku. */
export const hadSession = localStorage.getItem(SESSION_KEY) !== null

/** Permintaan yang menggantung dihentikan, supaya pengguna mendapat pesan dan bisa mencoba lagi. */
const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout })
}

export const supabase = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
  auth: { flowType: 'pkce', storageKey: SESSION_KEY },
  // Percobaan ulang sudah diatur TanStack Query, jadi tidak dobel di sini.
  db: { retry: false },
  global: { fetch: fetchWithTimeout },
})
