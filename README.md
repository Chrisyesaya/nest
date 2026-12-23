# Nest

Aplikasi keuangan pribadi yang menjawab satu pertanyaan: berapa uang yang masih aman dipakai hari ini.

<p>
  <img src="docs/gambar/hari-ini.png" width="24%" alt="Layar Hari ini: Rp308.333 masih aman dipakai, dengan grafik belanja sejak gajian">
  <img src="docs/gambar/catat.png" width="24%" alt="Mencatat dengan satu kalimat: kopi 25rb gopay, isiannya terisi sendiri">
  <img src="docs/gambar/anggaran.png" width="24%" alt="Sisa anggaran tiap kategori sampai gajian berikutnya">
  <img src="docs/gambar/lewat.png" width="24%" alt="Panel berubah merah saat anggaran sampai gajian sudah lewat">
</p>
<p>
  <img src="docs/gambar/laporan.png" width="24%" alt="Laporan bulan November dengan pengeluaran per kategori">
  <img src="docs/gambar/laptop.png" width="74%" alt="Layar Anggaran di laptop, dengan belanja harian dan tagihan tetap berdampingan">
</p>

Ketik "kopi 25rb gopay", dan jatah hari itu langsung dihitung ulang. Bisa dipasang di HP, dan jalan tanpa internet.

**[Pakai Nest](https://chrisyesaya.github.io/nest/)**, gratis dan tanpa akun. Catatanmu tersimpan di perangkatmu sendiri dan tidak dikirim ke mana pun. Kalau mau lihat-lihat dulu, ada [contohnya](https://chrisyesaya.github.io/nest/demo) dengan data fiktif.

## Kenapa dibuat

Aplikasi keuangan biasanya menunjukkan uang yang sudah habis. Yang dibutuhkan saat berdiri di depan kasir justru sebaliknya: masih boleh jajan berapa. Nest membagi sisa anggaran dengan sisa hari sampai gajian, dan menghitungnya lagi setiap ada pengeluaran.

Mencatatnya juga harus cepat, karena catatan yang merepotkan tidak akan bertahan seminggu. Jadi satu transaksi cukup satu kalimat.

## Yang bisa dilakukan

- Jatah harian dari gajian ke gajian, dengan tagihan tetap seperti kos dipisahkan
- Catat dengan satu kalimat, lalu koreksi sebelum disimpan
- Transfer antar akun yang tidak dihitung sebagai pengeluaran
- Anggaran per kategori, laporan bulanan, pencarian, dan ekspor CSV
- Dipasang di layar utama HP, dan mencatat tanpa internet
- Cadangan ke berkas, untuk pindah perangkat atau berjaga-jaga
- Opsional: sambungkan ke Supabase milikmu, supaya datanya sama di semua perangkat

## Bagian yang paling sulit

1. **Mengirim ulang tidak pernah menggandakan transaksi.** Id-nya dibuat di perangkat saat formulir dibuka, jadi menekan dua kali atau mencoba lagi setelah internet putus tetap menghasilkan satu baris. Tesnya memutus balasan server tepat setelah datanya tersimpan.
2. **Akses dijaga database, bukan tampilan.** Semua tabel memakai Row Level Security, dan foreign key-nya memastikan transaksi hanya bisa menunjuk akun milik orang yang sama. Tesnya menjalankan migrasi di PostgreSQL, lalu mencoba membobolnya sebagai pengguna lain.
3. **Angka yang bisa dibuktikan.** Aturannya ditulis dua kali dengan cara berbeda, lalu dicocokkan pada 9.000 set data acak. Tesnya diuji balik dengan memasukkan 18 kesalahan hitung, dan semuanya tertangkap.
4. **Diuji di Chrome Android, bukan jendela kecil di laptop.** Di sana baru terlihat bahwa keyboard menutupi tombol Simpan, dan terjemahan otomatis Chrome membekukan angka. Keduanya sudah diperbaiki.

Pertimbangannya ada di [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md).

## Susunan

```mermaid
flowchart LR
  pages[Layar] --> finance[finance<br/>hitungan, tanpa React]
  pages --> store{Store}
  store --> demo[Demo<br/>hanya di memori]
  store --> device[Tanpa akun<br/>IndexedDB di perangkat]
  store --> account[Akun]
  account --> server[server<br/>satu-satunya yang<br/>mengenal Supabase]
  server --> db[(PostgreSQL<br/>Row Level Security)]
```

```
src/
  finance/       hitungan jatah, saldo, anggaran, dan pembaca kalimat, tanpa React
  store/         data dan aksi untuk layar: demo, tanpa akun, dan dengan akun
  device/        penyimpanan di perangkat, untuk yang tanpa akun
  server/        satu-satunya yang berbicara dengan Supabase
  pages/         satu berkas per layar
  components/    bagian yang dipakai bersama
supabase/        skema, aturan akses, dan tesnya
e2e/             alur utama di browser
```

**Teknologi:** React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, dan Supabase. Demo dimuat terpisah, jadi tidak membawa kode yang mengakses data pengguna.

## Menjalankan

Butuh Node.js 22.22 atau lebih baru.

```
npm install
npm run dev        # lalu buka http://localhost:5173
```

Tanpa pengaturan apa pun, datanya tersimpan di browser. Untuk memakai akun Google dan beberapa perangkat, ikuti [docs/SAMBUNGKAN.md](docs/SAMBUNGKAN.md).

## Tes

```
npm test           # hitungan, skema, dan aturan akses di PostgreSQL
npm run test:e2e   # alur utama di Chrome, lebar 390 px dan 1280 px
npm run build      # cek tipe, lalu build
```

Tes browser mencakup internet lambat, server gagal, sesi berakhir, pemakaian dengan keyboard saja, huruf 200 persen, demo tanpa internet, dan pemeriksaan aksesibilitas otomatis (axe, aturan WCAG 2.2 AA) di semua layar.

## Keamanan

- Pengguna hanya bisa membaca dan mengubah barisnya sendiri, dan itu dipaksakan di database.
- Yang ada di browser hanya publishable key. Build-nya menolak key jenis lain.
- Nest tidak pernah meminta PIN atau password bank.
- Tanpa akun, tidak ada catatan yang dikirim ke mana pun. Rinciannya di [docs/PRIVASI.md](docs/PRIVASI.md).

Hasil pemeriksaannya, termasuk yang belum terbukti, ada di [docs/KEAMANAN.md](docs/KEAMANAN.md). Hasil audit hitungannya di [docs/AUDIT-KEUANGAN.md](docs/AUDIT-KEUANGAN.md).

## Batasan

- Login Google dan penyimpanan di Supabase baru diuji dengan server tiruan dan PostgreSQL di laptop, belum dengan project sungguhan.
- Tanpa akun, datanya hanya ada di satu browser. Kalau data browsernya dihapus atau perangkatnya hilang, yang tersisa hanya cadangannya. Nest mengingatkan setelah dua minggu, atau tiga hari di Safari.
- Di iPhone, Safari menghapus data situs yang tidak dibuka seminggu, kecuali Nest dipasang ke layar utama. Yang dipasang punya data sendiri, jadi pasang dulu sebelum mulai mencatat.
- Dengan akun, mencatat butuh internet.
- Kalau dua perangkat mengubah transaksi yang sama, yang terakhir disimpan yang berlaku.
- Project Supabase gratis dijeda setelah seminggu tidak dipakai, dan tidak punya cadangan otomatis.

Aturan produk dan rumusnya ada di [docs/PRD.md](docs/PRD.md).

## Ikut mengerjakan

Keadaan terakhirnya ada di [docs/STATUS.md](docs/STATUS.md), dan caranya di [CONTRIBUTING.md](CONTRIBUTING.md). Masalah keamanan dilaporkan lewat [SECURITY.md](SECURITY.md).

## Lisensi

[MIT](LICENSE). Boleh dipakai, diubah, dan disebarkan, asal keterangan lisensinya ikut disertakan. Tidak ada server bersama, jadi tidak ada catatan keuangan orang lain yang dikumpulkan.
