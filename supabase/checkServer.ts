import { pathToFileURL } from 'node:url'

const TABLES = ['settings', 'accounts', 'categories', 'transactions']

// Kode dari PostgREST dan PostgreSQL.
const TABLE_NOT_FOUND = 'PGRST205'
const NO_PERMISSION = '42501'

type Check = { name: string; isOk: boolean; hint: string }

/**
 * Memeriksa project Supabase dari luar, sebagai orang yang belum masuk. Hanya membaca, dan tidak pernah
 * meminta isi datanya.
 */
export async function checkServer(url: string, key: string, request: typeof fetch = fetch): Promise<Check[]> {
  const get = async (path: string) => {
    const response = await request(url + path, { headers: { apikey: key } })
    return { isOk: response.ok, body: await response.json().catch(() => null) }
  }

  const settings = await get('/auth/v1/settings')
  const connection = {
    name: 'Alamat dan key dikenali Supabase',
    isOk: settings.isOk,
    hint: 'Salin ulang keduanya dari Settings, API Keys. Pastikan juga project-nya tidak sedang dijeda.',
  }
  if (!settings.isOk) return [connection]

  const answers = await Promise.all(TABLES.map((table) => get(`/rest/v1/${table}?select=user_id&limit=1`)))
  return [
    connection,
    {
      name: 'Keempat tabelnya sudah ada',
      isOk: answers.every(({ body }) => body?.code !== TABLE_NOT_FOUND),
      hint: 'Jalankan isi folder supabase/migrations di SQL Editor.',
    },
    {
      name: 'Tanpa masuk, datanya tidak bisa dibaca',
      isOk: answers.every(({ isOk, body }) => !isOk && [NO_PERMISSION, TABLE_NOT_FOUND].includes(body?.code)),
      hint: 'BAHAYA. Jangan mengisi data dulu, dan jalankan ulang migrasinya di project yang baru.',
    },
    {
      name: 'Login Google menyala',
      isOk: settings.body?.external?.google === true,
      hint: 'Nyalakan di Authentication, Sign In / Providers, Google.',
    },
    {
      name: 'Pendaftaran sudah ditutup',
      isOk: settings.body?.disable_signup === true,
      hint: 'Setelah kamu berhasil masuk sekali, matikan "Allow new users to sign up".',
    },
  ]
}

async function run() {
  try {
    process.loadEnvFile('.env.local')
  } catch {
    throw new Error('Berkas .env.local belum ada. Caranya di docs/SAMBUNGKAN.md bagian 3.')
  }
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = process.env
  if (!url || !key) throw new Error('VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di .env.local belum diisi.')

  const checks = await checkServer(url, key)
  for (const { name, isOk, hint } of checks) console.log(isOk ? `lolos  ${name}` : `GAGAL  ${name}\n       ${hint}`)
  if (checks.some(({ isOk }) => !isOk)) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  run().catch((error: Error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
