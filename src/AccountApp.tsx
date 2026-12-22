import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode, useEffect } from 'react'
import { Loading } from './components/Loading'
import { LoadFailed } from './components/LoadFailed'
import { LoginPage } from './pages/LoginPage'
import { useAuth } from './server/useAuth'
import { AccountStore } from './store/AccountStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      // Berpindah aplikasi sebentar, misalnya untuk melihat saldo bank, tidak mengunduh semuanya lagi.
      staleTime: 30_000,
      // Saat offline tetap dicoba lalu gagal, supaya ada pesannya dan tidak memuat selamanya.
      networkMode: 'always',
      refetchOnReconnect: true,
    },
  },
})

// Jendela yang terlihat terus di sebelah jendela lain tidak pernah dianggap "dibuka lagi" oleh browser.
focusManager.setEventListener((onFocus) => {
  const refresh = () => onFocus()
  window.addEventListener('visibilitychange', refresh)
  window.addEventListener('focus', refresh)
  return () => {
    window.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('focus', refresh)
  }
})

/** Nest dengan akun sungguhan. Dimuat terpisah, jadi demo tidak membawa kode yang mengakses data pengguna. */
export default function AccountApp({ children }: { children: ReactNode }) {
  const { auth, signOut } = useAuth()
  const isSignedOut = auth.status === 'signed-out'

  useEffect(() => {
    if (isSignedOut) queryClient.clear()
  }, [isSignedOut])

  if (auth.status === 'checking') return <Loading />
  if (auth.status === 'unreachable') {
    return <LoadFailed reason="Cek internetmu, lalu coba lagi." onRetry={() => location.reload()} />
  }
  if (auth.status === 'signed-out') return <LoginPage hasExpired={auth.hasExpired} />
  return (
    <QueryClientProvider client={queryClient}>
      <AccountStore key={auth.user.id} user={auth.user} signOut={signOut}>
        {children}
      </AccountStore>
    </QueryClientProvider>
  )
}
