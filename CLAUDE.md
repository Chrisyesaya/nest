# Nest

Aplikasi keuangan pribadi. Sumber kebenaran: `docs/PRD.md`. Jangan menambah fitur di luar PRD. Kalau ada yang tidak jelas, tanya dulu.

## Perintah

- `npm run dev`: jalankan di laptop
- `npm run build`: cek tipe, lalu build ke `dist`
- `npm test`: jalankan tes

## Struktur

- `src/theme.css`: satu-satunya tempat warna, huruf, dan ukuran
- `src/components/`: komponen yang dipakai bersama
- `src/pages/`: satu berkas per layar
- `src/finance/`: logika nominal, jatah, saldo, dan catat cepat, tanpa React
- `src/tabs.ts`: daftar tab, dipakai navigasi dan route
- `src/store.tsx`: data dan aksi yang dipakai layar. Mode demo hanya di memori
- `src/demo/`: data contoh fiktif
- Setiap logika di `src/finance/` punya tes di berkas sebelahnya

## Tampilan

- Pakai token dari `theme.css`, jangan menulis kode warna di komponen.
- Tiap layar memakai `Page` dengan panel warna berisi satu hal terpenting. Panel merah hanya kalau anggaran lewat.
- Aksen hijau hanya untuk tombol dan grafik. Merah hanya untuk lewat batas dan hapus.
- Isi 17 px, keterangan paling kecil 15 px. Ukuran 13 px hanya untuk nama tab.
- Ukuran huruf memakai rem supaya ikut membesar. Area tekan minimal 44 px.
- Tanpa gradasi, bayangan, kartu bertumpuk, emoji, atau ikon berwarna-warni.
- Satu angka besar per layar. Gerakan hanya saat ada tindakan, dan ikut reduced motion.

## Data

- Nominal: bilangan bulat rupiah, tanpa desimal, selalu lebih dari nol.
- Tanggal: tanggal kalender di perangkat pengguna (`YYYY-MM-DD`), bukan timestamp atau UTC.
- Jatah dan Anggaran memakai periode gajian (`payPeriod`), Laporan memakai bulan kalender.
- Saldo dihitung dari saldo awal dan transaksi, tidak disimpan.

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
