# Nest

Aplikasi keuangan pribadi. Sumber kebenaran: `docs/PRD.md`. Jangan menambah fitur di luar PRD. Kalau ada yang tidak jelas, tanya dulu.

## Perintah

- `npm run dev`: jalankan di laptop
- `npm run build`: cek tipe, lalu build ke `dist`
- `npm test`: jalankan tes
- `npm run test:e2e`: alur utama di Chrome, lebar 390 px dan 1280 px
- `npm run check:server`: periksa pengaturan project Supabase yang sungguhan, hanya membaca

## Struktur

- `src/theme.css`: satu-satunya tempat warna, huruf, dan ukuran
- `src/components/`: komponen yang dipakai bersama
- `src/pages/`: satu berkas per layar
- `src/finance/`: logika nominal, jatah, saldo, dan catat cepat, tanpa React
- `src/tabs.ts`: daftar tab, dipakai navigasi dan route
- `src/store/`: data dan aksi yang dipakai layar. `DemoStore` hanya di memori, `DeviceStore` menyimpan di browser untuk yang tanpa akun, `AccountStore` menyimpan ke Supabase dulu, baru mengubah layar
- `src/server/`: satu-satunya yang memakai Supabase. Tidak boleh ikut dimuat di demo atau tanpa akun
- `src/device/`: IndexedDB, satu-satunya yang menyentuh penyimpanan di perangkat
- `supabase/`: migrasi dan tes aksesnya. Setiap tabel baru wajib punya Row Level Security dan tes
- `e2e/`: tes browser. `fakeServer.ts` meniru Supabase untuk menguji internet lambat dan gagal
- `src/demo/`: data contoh fiktif
- `.github/workflows/periksa.yml`: tes di tiap perubahan, lalu versi tanpa akun di GitHub Pages dari `main`. Repo ini publik
- `docs/ARSITEKTUR.md`: susunan dan alasan keputusannya. `docs/KEAMANAN.md` dan `docs/AUDIT-KEUANGAN.md`: hasil audit, perbarui kalau aturannya berubah
- Setiap logika di `src/finance/` punya tes di berkas sebelahnya

## Tampilan

- Pakai token dari `theme.css`, jangan menulis kode warna di komponen.
- Tiap layar memakai `Page` dengan panel warna berisi satu hal terpenting. Panel merah hanya kalau anggaran lewat.
- Aksen hijau hanya untuk tombol dan grafik. Merah hanya untuk lewat batas dan hapus.
- Isi 17 px, keterangan paling kecil 15 px. Ukuran 13 px hanya untuk nama tab.
- Ukuran huruf memakai rem supaya ikut membesar. Area tekan minimal 44 px.
- Tanpa gradasi, bayangan, kartu bertumpuk, emoji, atau ikon berwarna-warni.
- Satu elemen berisi satu teks utuh, misalnya {`sisa ${nominal}`}, bukan `sisa {nominal}`. Terjemahan otomatis Chrome membekukan teks yang disambung, jadi angkanya salah.
- Formulir di sheet memakai `SubmitBar`, supaya tombolnya tetap terlihat di atas keyboard HP.
- Satu angka besar per layar. Gerakan hanya saat ada tindakan, dan ikut reduced motion.

## Data

- Nominal: bilangan bulat rupiah, tanpa desimal, selalu lebih dari nol.
- Tanggal: tanggal kalender di perangkat pengguna (`YYYY-MM-DD`), bukan timestamp atau UTC.
- Jatah dan Anggaran memakai periode gajian (`payPeriod`), Laporan memakai bulan kalender.
- Saldo dihitung dari saldo awal dan transaksi, tidak disimpan. Hitungan yang mengubah data memakai `loadLatest()`, bukan data di layar.

## Cara menulis kode

- Do not over-engineer.
- Do not add unnecessary dependencies.
- Do not duplicate business logic.
- Keep financial calculations independent from UI components.
- Prefer readable and maintainable code over clever code.
- Never sacrifice data accuracy or security for visual convenience.
- Preserve existing functionality when refactoring.
- Avoid changing established design decisions without a clear reason.

## Tidak boleh

- Memasukkan secret key, `.env`, atau data keuangan asli ke repo.
- Meminta PIN atau password bank.
- Mengubah rumus di PRD tanpa menjelaskan masalahnya dulu.

## Alur kerja

Satu branch per tugas, commit kecil yang jelas. Build dan tes harus lolos sebelum bilang selesai.
