# Nest

Aplikasi keuangan pribadi yang menjawab satu pertanyaan: berapa uang yang masih aman dipakai hari ini.

<p>
  <img src="docs/gambar/hari-ini.png" width="24%" alt="Layar Hari ini: Rp308.333 masih aman dipakai, dengan grafik belanja sejak gajian">
  <img src="docs/gambar/catat.png" width="24%" alt="Mencatat dengan satu kalimat: kopi 25rb gopay, isiannya terisi sendiri">
  <img src="docs/gambar/anggaran.png" width="24%" alt="Sisa anggaran tiap kategori sampai gajian berikutnya">
  <img src="docs/gambar/laporan.png" width="24%" alt="Laporan bulanan dengan pengeluaran per kategori">
</p>

Ketik “kopi 25rb gopay”, dan jatah hari itu langsung dihitung ulang. Bisa dipasang di HP, dan datanya sama di semua perangkat.

**Mencobanya:** jalankan seperti di bawah, lalu buka `/demo`. Tidak perlu akun, dan semua datanya contoh.

## Tiga keputusan teknis

1. **Mengirim ulang tidak pernah menggandakan transaksi.** Id-nya dibuat di perangkat saat formulir dibuka, jadi klik dua kali atau mencoba lagi setelah internet putus tetap menghasilkan satu baris. Tesnya memutus balasan server tepat setelah datanya tersimpan.
2. **Akses dijaga database, bukan tampilan.** Semua tabel memakai Row Level Security, dan foreign key-nya memastikan transaksi hanya bisa menunjuk akun dan kategori milik orang yang sama. Tesnya menjalankan migrasi di PostgreSQL, lalu mencoba membobolnya sebagai pengguna lain.
3. **Hitungan uang terpisah dari tampilan.** `src/finance` tidak mengenal React, dan nominalnya selalu bilangan bulat rupiah. Aturan seperti “transfer tidak mengubah total saldo” diperiksa pada 500 set data acak.

## Menjalankan

Butuh Node.js 22.22 atau lebih baru.

```
npm install
npm run dev        # lalu buka http://localhost:5173/demo
```

Tanpa pengaturan apa pun, Nest berjalan sebagai demo. Untuk memakai data sendiri, ikuti [docs/SAMBUNGKAN.md](docs/SAMBUNGKAN.md).

## Susunan

```
src/
  finance/       hitungan jatah, saldo, anggaran, dan pembaca kalimat, tanpa React
  store/         data dan aksi untuk layar: satu versi demo, satu versi akun
  server/        satu-satunya yang berbicara dengan Supabase
  pages/         satu berkas per layar
  components/    bagian yang dipakai bersama
supabase/        skema, aturan akses, dan tesnya
e2e/             alur utama di browser
```

React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, dan Supabase. Demo dimuat terpisah, jadi tidak membawa kode yang mengakses data pengguna.

## Tes

```
npm test           # hitungan, skema, dan aturan akses di PostgreSQL
npm run test:e2e   # alur utama di Chrome, lebar 390 px dan 1280 px
npm run build      # cek tipe, lalu build
```

Tes browser mencakup internet lambat, server gagal, sesi berakhir, pemakaian dengan keyboard saja, huruf 200 persen, dan demo tanpa internet.

Aturan produk dan rumusnya ada di [docs/PRD.md](docs/PRD.md).
