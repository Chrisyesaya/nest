import { isAuthRetryableFetchError, type User } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { hadSession, supabase } from './supabase'

// Supabase bisa mencoba memperpanjang sesi sampai setengah menit. Pengguna tidak perlu menunggu selama itu.
const PATIENCE_MS = 6_000
const OFFLINE_PATIENCE_MS = 500

type Auth =
  | { status: 'checking' }
  | { status: 'unreachable' }
  | { status: 'signed-out'; hasExpired: boolean }
  | { status: 'signed-in'; user: User }

/** Mengikuti sesi di perangkat ini, termasuk saat berakhir atau keluar dari tab lain. */
export function useAuth() {
  const [auth, setAuth] = useState<Auth>({ status: 'checking' })
  const isLeaving = useRef(false)

  useEffect(() => {
    async function readSession() {
      const timer = setTimeout(() => setAuth({ status: 'unreachable' }), navigator.onLine ? PATIENCE_MS : OFFLINE_PATIENCE_MS)
      const { data, error } = await supabase.auth.getSession()
      clearTimeout(timer)
      if (data.session) setAuth({ status: 'signed-in', user: data.session.user })
      // Sesinya masih ada, hanya belum bisa diperbarui. Jangan disuruh masuk ulang.
      else if (isAuthRetryableFetchError(error)) setAuth({ status: 'unreachable' })
      else setAuth({ status: 'signed-out', hasExpired: hadSession })
    }
    void readSession()

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      if (session) setAuth({ status: 'signed-in', user: session.user })
      else setAuth({ status: 'signed-out', hasExpired: !isLeaving.current })
      isLeaving.current = false
    })
    return () => data.subscription.unsubscribe()
  }, [])

  /** Hanya keluar dari perangkat ini. Tetap berhasil walaupun sedang tidak ada internet. */
  const signOut = useCallback(async () => {
    isLeaving.current = true
    await supabase.auth.signOut({ scope: 'local' })
  }, [])

  return { auth, signOut }
}
