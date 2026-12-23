import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../components/Button'
import { Cover } from '../components/Cover'
import { Logo } from '../components/Logo'
import { supabase } from '../server/supabase'

export function LoginPage({ hasExpired }: { hasExpired: boolean }) {
  const navigate = useNavigate()
  const [error, setError] = useState(() => readLoginError() ?? (hasExpired ? EXPIRED : null))
  const [isOpening, setIsOpening] = useState(false)

  // Alasan gagalnya sudah dibaca. Alamatnya dibersihkan supaya tidak muncul lagi saat dimuat ulang.
  useEffect(() => void navigate('/', { replace: true }), [navigate])

  // Tombol Kembali bisa memunculkan halaman ini persis seperti saat ditinggalkan, dengan tombol terkunci.
  useEffect(() => {
    const unlock = (event: PageTransitionEvent) => event.persisted && setIsOpening(false)
    window.addEventListener('pageshow', unlock)
    return () => window.removeEventListener('pageshow', unlock)
  }, [])

  async function signIn() {
    setIsOpening(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin, queryParams: { prompt: 'select_account' } },
    })
    if (error) {
      setError(FAILED)
      setIsOpening(false)
    }
  }

  return (
    <Cover title="Masuk">
      <div>
        <Logo className="size-14 rounded-group" />
        <h1 className="mt-6 text-figure font-bold">Nest</h1>
        <p className="mt-2 text-lead">Lihat berapa uang yang masih aman dipakai hari ini.</p>
      </div>
      <p role="alert" className="font-semibold empty:hidden">
        {error}
      </p>
      <div className="flex flex-col gap-3">
        <Button variant="onPanel" isBusy={isOpening} onClick={signIn}>
          {isOpening ? 'Membuka Google…' : 'Masuk dengan Google'}
        </Button>
        {/* Bukan Link: demo dibuka sebagai halaman terpisah, tanpa akses ke akun. */}
        <a
          href="/demo"
          className="flex min-h-13 items-center justify-center rounded-group border border-surface/40 px-4 font-semibold hover:bg-surface/10"
        >
          Coba demonya dulu
        </a>
      </div>
      <p className="text-caption text-surface/85">
        Demo memakai data contoh dan tidak perlu akun.
      </p>
    </Cover>
  )
}

const FAILED = 'Belum berhasil masuk. Coba lagi.'
const EXPIRED = 'Sesimu berakhir. Masuk lagi untuk melanjutkan.'

/** Google dan Supabase mengirim alasan gagalnya lewat alamat halaman. */
function readLoginError(): string | null {
  const params = new URLSearchParams(`${location.search.slice(1)}&${location.hash.slice(1)}`)
  // Kode yang masih tersisa berarti gagal ditukar dengan sesi, dan Supabase tidak mengabarkannya.
  if (!params.has('error') && !params.has('code')) return null
  return params.get('error_code') === 'signup_disabled'
    ? 'Akun itu bukan pemilik Nest ini. Kamu tetap bisa mencoba demonya.'
    : FAILED
}
