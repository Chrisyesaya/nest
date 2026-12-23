# Menyambungkan Nest ke akunmu

Selama belum disambungkan, Nest dipakai tanpa akun dan datanya hanya ada di browsermu. Yang kamu butuhkan: akun [Supabase](https://supabase.com/dashboard), [Google Cloud](https://console.cloud.google.com), dan [Vercel](https://vercel.com). Paket gratisnya cukup.

Jangan pernah menaruh **secret key** (`sb_secret_...`) atau Client Secret Google di folder ini. Yang masuk ke Nest hanya publishable key, dan build-nya menolak yang lain.

## 1. Database

1. Buat project di Supabase dengan nama `nest`. Pilih region yang dekat, misalnya Singapore.
2. Buka **SQL Editor**, tempel seluruh isi `supabase/migrations/20261222160000_skema_awal.sql`, lalu jalankan sekali.

## 2. Login Google

1. Di Google Cloud, buka [Clients](https://console.cloud.google.com/auth/clients/create) dan buat OAuth client jenis **Web application**.
2. **Authorized JavaScript origins:** `http://localhost:5173`. Alamat Vercel-nya ditambahkan nanti.
3. **Authorized redirect URIs:** salin Callback URL dari Supabase, bagian [Sign In / Providers, Google](https://supabase.com/dashboard/project/_/auth/providers?provider=Google).
4. Tempel Client ID dan Client Secret ke halaman Google di Supabase tadi, lalu nyalakan.
5. Di Supabase, [URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration), isi Site URL dan Redirect URLs dengan `http://localhost:5173`.

## 3. Jalankan

1. Salin `.env.example` menjadi `.env.local`.
2. Isi alamat project dan publishable key dari [Settings, API Keys](https://supabase.com/dashboard/project/_/settings/api-keys/).
3. `npm run dev`, buka `http://localhost:5173`, lalu masuk dengan Google dan isi formulir pertamanya.
4. **Tutup pendaftaran.** Setelah kamu berhasil masuk, matikan [Allow new users to sign up](https://supabase.com/dashboard/project/_/auth/providers). Sejak itu hanya akunmu yang bisa masuk, dan orang lain diarahkan ke demo.
5. **Periksa hasilnya** dengan `npm run check:server`. Perintah ini hanya membaca pengaturannya dari luar, dan menyebutkan apa yang masih kurang. Lanjutkan kalau semuanya lolos.

## 4. Tayangkan

1. Di Vercel, import repo ini. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`, lalu deploy.
2. Tambahkan alamat Vercel-nya ke Authorized JavaScript origins di Google.
3. Ganti Site URL di Supabase dengan alamat itu. Redirect URLs berisi alamat itu dan `http://localhost:5173`.
4. Buka dari HP, lalu pilih **Tambahkan ke layar utama** di menu Chrome.

Kalau tidak butuh akun, lewati bagian 1 sampai 3 dan deploy tanpa mengisi apa pun.

Datamu yang sudah tersimpan tanpa akun tidak ikut pindah ke Supabase.

## 5. Uji keamanannya

Tes ini mencoba membaca dan mengubah data orang lain lewat API project sungguhan. Semua data penggunanya dihapus, jadi **jangan pakai project yang berisi datamu**.

1. Buat project Supabase kedua, misalnya `nest-tes`, dan jalankan migrasi yang sama.
2. Di **Authentication, Users**, tambahkan dua pengguna email dengan password yang sama.
3. Buat `.env.test.local` berisi lima baris `NEST_TEST_...` dari `.env.example`.
4. `npm test`. Bagian “lewat API Supabase” harus ikut jalan, bukan dilewati.
