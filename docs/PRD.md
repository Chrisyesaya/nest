# Nest: PRD dan rencana pengerjaan

Dec 22, 2026 · @Christopher Yesaya Susanto

Nest adalah aplikasi keuangan pribadi yang menjawab satu pertanyaan: berapa uang yang masih aman dipakai hari ini. Aplikasinya berjalan di web, bisa dipasang di HP, dan datanya sama di semua perangkat.

## Masalah dan batasan

Aplikasi keuangan biasanya menunjukkan uang yang sudah habis. Nest menunjukkan jatah yang tersisa untuk hari ini, lalu menyesuaikannya sendiri setiap kali ada pengeluaran.

**Pengguna utama:** orang yang menerima uang sebulan sekali, memakai tunai, bank, dan e-wallet sekaligus, dan malas mengisi formulir panjang.

**Versi pertama berhasil kalau:**

- Mencatat satu transaksi selesai dalam satu kalimat, tanpa pindah halaman.
- Jatah hari ini terlihat begitu aplikasi dibuka, tanpa menggulir.
- Transaksi yang dicatat di HP muncul di laptop saat aplikasinya dibuka.
- Orang lain bisa mencoba aplikasinya lewat link, tanpa membuat akun.
- Orang lain bisa memakainya untuk uangnya sendiri, tanpa akun dan tanpa menitipkan datanya. Ditambahkan 23 Desember 2026, karena demo saja tidak membantu siapa pun mengatur uangnya.

**Tidak dikerjakan di versi pertama:** target tabungan, sambungan otomatis ke bank, scan struk, investasi, multi mata uang, akun bersama, dan pencatatan saat offline untuk yang masuk dengan akun.

## Prinsip pengembangan

Nest harus tetap menjadi aplikasi keuangan pribadi yang sederhana, cepat, dan dapat dipercaya. Prinsip ini berlaku di semua tahap.

Sebelum menambahkan fitur, library, abstraksi, atau komponen baru, evaluasi dulu apakah hal itu benar-benar menyelesaikan masalah pengguna.

- Do not over-engineer.
- Do not add unnecessary dependencies.
- Do not duplicate business logic.
- Keep financial calculations independent from UI components.
- Prefer readable and maintainable code over clever code.
- Never sacrifice data accuracy or security for visual convenience.
- Preserve existing functionality when refactoring.
- Avoid changing established design decisions without a clear reason.

**Setiap perubahan** menjelaskan masalah yang diselesaikan, alasan pendekatan yang dipilih, dan bagaimana perubahan itu diuji. Tulis ketiganya di deskripsi pull request.

**Definition of done:** fitur bukan sekadar terlihat selesai, tetapi berfungsi dengan benar, sudah diuji, aman, responsif, dan konsisten dengan keseluruhan pengalaman Nest.

## Tampilan

Rasanya seperti aplikasi bawaan iPhone: daftar yang rapi, banyak ruang kosong, dan satu keluarga warna. Ciri khas Nest adalah panel warna di atas tiap layar, berisi satu hal terpenting di layar itu.

Diubah 22 Desember 2026 setelah tampilan pertama terasa biasa saja dan hurufnya kurang terbaca di laptop Windows.

*Diagram: Tiga layar utama, satu hal penting di tiap layar (Hari ini, Catat, dan Anggaran · angka contoh)*

+ Hari ini
  + Masih aman dipakai
  + Rp82.000
  + Terakhir dicatat
  + Kopi · Rp25.000
  + Bensin · Rp30.000
  + Hari ini · Transaksi · Anggaran · Laporan
+ Catat
  + Nominal · Rp25.000
  + Kategori · Makan
  + Akun · GoPay
  + Tanggal · Hari ini
  + kopi 25rb gopay
  + Simpan
+ Anggaran
  + Belanja harian
  + Makan · sisa 420 rb
  + Transport · sisa 190 rb
  + Hiburan · lewat 35 rb
  + Tagihan tetap
  + Kos · lunas
  + Internet · belum dibayar
  + Hari ini · Transaksi · Anggaran · Laporan
+ Buka, langsung tahu jatah · Ketik satu kalimat · Lihat yang hampir habis

Gambar ini menunjukkan susunan, bukan warna akhir. Tombol tambah membuka sheet dari bawah, jadi mencatat tidak pernah meninggalkan layar yang sedang dibuka.

| Unsur | Aturan |
| --- | --- |
| Huruf | Hanken Grotesk di semua perangkat, supaya hasil yang diperiksa di laptop sama dengan di HP |
| Ukuran | Judul 24 px, isi 17 px, keterangan 15 px, nama tab 13 px. Jatah harian 64 px, angka utama layar lain 44 px |
| Warna dasar | Latar `#EEF2F0`, permukaan `#FFFFFF`, teks `#12211F`, teks kedua `#4B5C59` |
| Panel atas | `#0C4A46` dengan teks putih. Berubah menjadi `#8F231D` di Hari ini dan Anggaran kalau jatah atau anggarannya lewat |
| Warna aksen | Hijau kebiruan `#0B7A75`, hanya untuk tombol dan grafik |
| Merah | `#B92D25` dan panel merah, hanya untuk yang lewat batas dan tombol hapus |
| Bentuk | Daftar dalam grup bersudut 16 px dengan garis pemisah tipis, tanpa bayangan |
| Navigasi | Tab bar bawah di HP dengan ikon garis satu warna dan tombol Catat di tengah, sidebar di laptop |
| Gerak | Hanya saat ada tindakan: sheet naik, angka jatah berubah. Ikuti pengaturan reduce motion |
| Sentuhan | Area tekan minimal 44 px |

**Hindari:** gradasi, kartu bertumpuk, ikon berwarna-warni, emoji, dan lebih dari satu angka besar di satu layar.

## Fitur versi pertama

Ada empat tab: Hari ini, Transaksi, Anggaran, dan Laporan. Pengaturan dibuka dari foto profil di kanan atas.

| Fitur | Isi | Selesai kalau |
| --- | --- | --- |
| Masuk | Login dengan Google, hanya untuk akun pemilik. Orang lain memakainya tanpa akun | Sesi tetap ada setelah browser ditutup |
| Mode demo | Data contoh, tanpa login, di alamat `/demo` | Bisa dibuka dari halaman login dan tidak menyimpan apa pun ke database |
| Tanpa akun | Data tersimpan di perangkat pengguna dan tidak dikirim ke mana pun. Dipakai di alamat utama kalau aplikasinya dibangun tanpa Supabase | Datanya tetap ada setelah browser ditutup, dan mencatat bisa tanpa internet |
| Cadangan | Hanya untuk yang tanpa akun: unduh berkas, lalu pulihkan di perangkat mana pun. Diingatkan setelah 14 hari ada catatan yang belum dicadangkan, atau 3 hari di Safari yang menghapus data situs setelah seminggu tidak dibuka | Berkas yang rusak ditolak tanpa mengubah data, dan memulihkan bisa diurungkan |
| Mulai pertama kali | Satu formulir: akun, saldo, tanggal gajian, batas belanja, dan (opsional) yang sudah terpakai sejak gajian, supaya jatah pertama tidak terlalu besar | Pengguna baru langsung melihat jatah harian setelah selesai |
| Hari ini | Jatah tersisa, grafik harian sejak gajian, transaksi terakhir, total saldo | Angkanya berubah langsung setelah transaksi disimpan |
| Catat cepat | Ketik “kopi 25rb gopay”, lalu simpan | Nominal, kategori, akun, dan tanggal terbaca, dan bisa dikoreksi sebelum disimpan |
| Transaksi | Daftar per tanggal, cari, filter, ubah, hapus | Hapus bisa diurungkan |
| Transfer | Pindah uang antar akun | Total saldo tidak berubah dan tidak dihitung sebagai pengeluaran |
| Anggaran | Batas per kategori, penanda tagihan tetap. Kategori bisa ditambah, diganti namanya, dan dihapus | Kategori yang lewat batas terlihat jelas |
| Laporan | Masuk, keluar, dan rincian kategori per bulan | Bisa pindah bulan dan membuka transaksi dari satu kategori |
| Pengaturan | Kelola akun dan saldonya, tanggal gajian, ekspor CSV, keluar, hapus semua data | Hapus semua data meminta konfirmasi |
| Versi baru | Aplikasi yang masih terbuka mengabarkan ada versi baru | Baru dipakai setelah disetujui, supaya isian yang sedang diketik tidak hilang |

**Setelah versi pertama:** target tabungan, transaksi berulang, pengingat tagihan, dan pencatatan offline untuk yang masuk dengan akun.

## Aturan hitungan

### Jatah harian

Jatah hari ini adalah sisa anggaran belanja dibagi sisa hari sampai sebelum gajian berikutnya, termasuk hari ini. Hasilnya dikurangi pengeluaran hari ini.

**Periode gajian** mulai di tanggal gajian dan berakhir sehari sebelum gajian berikutnya. Gajian tanggal 25 berarti periode 25 November sampai 24 Desember. Kalau bulannya lebih pendek dari tanggal gajian, dipakai hari terakhir bulan itu.

Contoh dengan gajian tanggal 1: anggaran belanja Rp3.100.000 di bulan 31 hari memberi jatah Rp100.000 per hari. Kalau tanggal 1 terpakai Rp400.000, jatah tanggal 2 menjadi Rp2.700.000 dibagi 30, yaitu Rp90.000.

- **Tagihan tetap** seperti kos dan internet dipisahkan dan tidak masuk jatah harian. Kalau tagihannya melebihi batas, hanya kelebihannya yang memotong jatah.
- **Pengeluaran tanpa kategori** atau tanpa batas tetap memotong jatah.
- **Transaksi bertanggal besok atau setelahnya** belum dihitung.
- **Kalau anggaran sampai gajian sudah habis,** tampilkan jumlah kelebihannya, bukan angka nol.
- **Kalau belum ada anggaran,** tampilkan ajakan mengisi batas, bukan Rp0.

**Hal yang harus selalu sama hasilnya:**

- **Pembulatan:** jatah harian dibulatkan ke bawah ke rupiah penuh. Sisanya tidak hilang, karena jatah dihitung ulang dari sisa anggaran setiap hari.
- **Batas diubah di tengah periode:** batas baru berlaku sejak gajian terakhir, lalu sisa jatah dihitung ulang. Laporan bulan lama tidak menampilkan batas, jadi tidak ikut berubah.
- **Saldo akun:** saldo awal ditambah semua transaksi sampai hari ini. Transaksi bertanggal besok atau setelahnya baru masuk pada tanggalnya.
- **Laporan tetap per bulan kalender,** jadi angkanya bisa berbeda dari Anggaran yang per periode gajian.
- **Pergantian hari:** mengikuti tanggal di perangkat pengguna, bukan UTC.

### Catat cepat

| Yang diketik | Hasil |
| --- | --- |
| kopi 25rb gopay | Pengeluaran Rp25.000, Makan & minum, GoPay, hari ini |
| gaji 5,2jt bca | Pemasukan Rp5.200.000, Gaji, BCA |
| bensin 30rb kemarin | Pengeluaran Rp30.000, Transport, tanggal kemarin |
| 2 kopi 50rb | Pengeluaran Rp50.000, bukan Rp2 |
| transfer 500rb bca ke gopay | Transfer Rp500.000 dari BCA ke GoPay |
| kopi | Belum bisa disimpan, minta nominal |

- Satuan yang dikenali: rb, ribu, k, jt, juta, serta angka biasa seperti 25.000.
- Kategori ditebak dari catatan yang sama sebelumnya, lalu dari kata kunci kategori.
- Akun yang tidak disebut memakai akun terakhir.
- Di HP, isian dan tombol Simpan tetap terlihat di atas keyboard. Nominal yang diketik dengan angka saja langsung ditunjukkan rupiahnya.

### Mencocokkan saldo

Mengubah saldo akun menggeser saldo awalnya, bukan membuat transaksi. Selisihnya dihitung dari data terbaru di server, bukan dari yang tampil di layar. Kalau data terbarunya tidak bisa dimuat, saldonya tidak diubah.

## Tech stack dan hosting

React dan TypeScript di depan, Supabase sebagai backend, Vercel untuk hosting. Tidak ada server sendiri yang harus dirawat.

| Bagian | Pilihan | Alasan |
| --- | --- | --- |
| Tampilan | React 19, TypeScript 7 | Kamu sudah memakai React, dan tipe data mencegah salah hitung uang |
| Build | Vite 8 | Cepat, dan hasilnya file statis |
| Styling | Tailwind CSS 4 | Warna dan ukuran diatur di satu tempat |
| Animasi | Motion 15 | Gerakan sheet dan perpindahan halaman ala iOS |
| Navigasi | React Router 8 | Tiap tab punya alamat sendiri |
| Data dari server | TanStack Query 5 | Cache dan pembaruan saat aplikasi dibuka lagi |
| Backend | Supabase | PostgreSQL, login Google, dan aturan akses dalam satu layanan |
| Pasang di HP | vite-plugin-pwa 2 | Bisa ditambahkan ke Home Screen |
| Tes | Vitest 5, Playwright 1 | Tes hitungan dan alur utama |
| Hosting | Vercel | Setiap push ke `main` langsung tayang |

Versi di atas adalah rilis terbaru di npm per 22 Desember 2026. Kalau ada paket yang bentrok saat dipasang, turunkan paket itu satu versi major.

**Batas paket gratis:**

- Supabase memberi database 500 MB dan dua project aktif. Project dijeda setelah seminggu tanpa aktivitas ([harga Supabase](https://supabase.com/pricing.md)). Mode demo tidak memakai database, jadi link portfolio tetap bisa dicoba saat itu terjadi.
- Paket Hobby Vercel hanya untuk pemakaian pribadi nonkomersial ([aturan Vercel](https://vercel.com/docs/limits/fair-use-guidelines)).

## Database dan keamanan

Empat tabel cukup untuk versi pertama. Semua tabel punya `user_id`, `created_at`, dan `updated_at`. Semua kecuali `settings` juga punya `id` (uuid).

| Tabel | Kolom | Catatan |
| --- | --- | --- |
| `settings` | `payday` | Satu baris per pengguna. Tanggal gajian, 1 sampai 31 |
| `accounts` | `name`, `opening_balance` | Saldo sekarang dihitung dari saldo awal dan transaksi, tidak disimpan |
| `categories` | `name`, `type`, `monthly_limit`, `is_fixed`, `keywords` | `type`: expense atau income. `monthly_limit` boleh kosong |
| `transactions` | `type`, `amount`, `date`, `note`, `account_id`, `to_account_id`, `category_id` | `type`: expense, income, atau transfer. `to_account_id` hanya untuk transfer |

**Aturan data:**

- Nominal disimpan sebagai `bigint` dalam rupiah penuh, tanpa desimal, dan selalu lebih dari nol.
- Tanggal memakai tipe `date`, bukan timestamp, supaya tidak bergeser karena zona waktu.
- Akun yang masih punya transaksi tidak bisa dihapus. Kategori yang dihapus membuat transaksinya jadi tanpa kategori.

**Mencegah transaksi ganda:** `id` transaksi dibuat di perangkat saat formulir dibuka, lalu dikirim ulang dengan `id` yang sama kalau gagal. Database menolak `id` yang sudah ada, jadi klik dua kali atau retry tetap menghasilkan satu transaksi.

**Pengujian terpisah dari produksi:** pakai satu project Supabase untuk pengujian dan satu untuk produksi. Ini memakai seluruh jatah dua project aktif di paket gratis.

**Keamanan:**

- Row Level Security aktif di semua tabel. Pengguna hanya bisa membaca dan mengubah baris dengan `user_id` miliknya.
- Transaksi hanya boleh menunjuk akun dan kategori milik pengguna yang sama.
- Di frontend hanya ada publishable key. Secret key tidak pernah masuk ke kode atau repo.
- File `.env` masuk `.gitignore`. Repo hanya berisi `.env.example`.

## Rencana pengerjaan

Kerjakan berurutan. Setiap tugas menjadi satu issue, satu branch, dan satu pull request, supaya riwayatnya rapi dan kontribusinya tercatat wajar.

### Tahap 1: Fondasi

- [x] Buat project Vite, React, TypeScript, dan Tailwind
- [ ] Hubungkan repo ke Vercel, dan arahkan semua route ke index.html supaya refresh tidak 404
- [x] Buat kerangka empat tab, judul besar, dan sheet
- [x] Atur warna, huruf, dan ukuran di satu berkas

Selesai kalau kerangka kosongnya bisa dibuka lewat link Vercel di HP.

### Tahap 2: Logika hitungan

- [x] Baca dan tulis nominal rupiah
- [x] Baca kalimat catat cepat
- [x] Hitung jatah harian dan saldo akun
- [x] Tulis tes untuk semua contoh di bagian Aturan hitungan

Selesai kalau semua tes dan Quality Gate 1 lolos. Logika ini tidak bergantung pada tampilan atau database.

### Tahap 3: Layar dengan data contoh

- [x] Hari ini
- [x] Catat cepat dan formulir lengkap
- [x] Transaksi
- [x] Anggaran
- [x] Laporan

Selesai kalau mode demo bisa dipakai penuh. Di titik ini aplikasinya sudah layak dipajang di portfolio.

### Tahap 4: Akun dan database

- [ ] Buat project Supabase, tabel, dan Row Level Security lewat file migrasi (berkasnya siap dan teruji, project-nya belum dibuat)
- [ ] Login Google (kodenya siap, menunggu project Supabase)
- [x] Alur mulai pertama kali
- [ ] Simpan dan ambil data dari Supabase (teruji dengan PostgREST lokal, menunggu project Supabase)
- [ ] Siapkan project Supabase terpisah dan dua akun untuk pengujian

Selesai kalau transaksi dari HP muncul di laptop, serta Quality Gate 2 dan 4 lolos.

### Tahap 5: Rapikan dan rilis

- [x] Pasang ke Home Screen
- [x] Pesan kosong, pesan error, dan keadaan memuat
- [x] Cek keyboard, kontras, dan ukuran huruf besar
- [x] Ekspor CSV dan hapus semua data
- [x] Tes alur utama dengan Playwright
- [x] README dengan screenshot dan link demo
- [x] Audit hitungan dan keamanan, hasilnya di `docs/AUDIT-KEUANGAN.md` dan `docs/KEAMANAN.md`

Selesai kalau Quality Gate 3 dan 5 lolos, dan kamu sudah memakainya sendiri seminggu tanpa kembali ke catatan lama.

## Quality gates

Lima pemeriksaan ini menentukan boleh atau tidaknya lanjut ke tahap berikutnya.

| Gate | Kapan |
| --- | --- |
| 1. Financial Integrity | Setelah Tahap 2, sebelum mulai Tahap 3 |
| 2. Security & Privacy | Akhir Tahap 4 |
| 3. UI/UX & Accessibility | Tahap 5, setelah semua layar selesai |
| 4. Reliability & Performance | Akhir Tahap 4, setelah Supabase terhubung |
| 5. Production Readiness | Tahap 5, terakhir sebelum publikasi |

### Gate 1: Financial Integrity Audit

Bertindak sebagai senior engineer yang bertanggung jawab atas akurasi aplikasi keuangan. Audit seluruh logika perhitungan Nest.

Periksa dan uji:

- Saldo akun selalu konsisten dengan saldo awal dan seluruh transaksi.
- Transfer antar akun tidak mengubah total kekayaan pengguna.
- Ubah dan hapus transaksi memperbarui seluruh perhitungan terkait dengan benar.
- Transaksi yang terkirim dua kali tidak dihitung dua kali akibat double-click atau retry. Di gate ini cukup logikanya. Pengujian dengan database ada di Gate 4.
- Transaksi masa depan tidak memengaruhi jatah hari ini sebelum waktunya.
- Perubahan anggaran di tengah bulan menghasilkan perhitungan yang konsisten.
- Perhitungan benar pada pergantian bulan, tahun, tahun kabisat, dan zona waktu.
- Nominal rupiah tidak mengalami kesalahan pembulatan atau kehilangan presisi.

Buat automated test untuk setiap temuan. Prioritaskan invariant, yaitu aturan yang harus selalu benar, bukan hanya contoh input tertentu. Jangan mengubah rumus bisnis di PRD tanpa menjelaskan masalahnya terlebih dahulu.

### Gate 2: Security & Privacy Audit

Bertindak sebagai security engineer yang mencoba mengakses data pengguna lain.

Periksa:

- Row Level Security pada seluruh tabel Supabase.
- SELECT, INSERT, UPDATE, dan DELETE dibatasi berdasarkan pengguna yang sedang login.
- Manipulasi `user_id` tidak membuka data orang lain.
- Transaksi tidak bisa memakai `account_id`, `to_account_id`, atau `category_id` milik pengguna lain.
- Transaksi pengguna lain tidak bisa dibaca atau diubah langsung lewat Supabase API.
- Autentikasi, sesi, logout, dan alur OAuth Google.
- Mode demo benar-benar terpisah, tidak bisa membaca atau menulis data pengguna.
- Secret key, service role key, dan kredensial sensitif tidak masuk ke frontend, build, log, maupun Git history.
- Konfigurasi environment dan redirect URL untuk deployment.

Gunakan minimal dua akun pengujian dan uji lewat API, bukan hanya lewat tampilan. Jangan melakukan pengujian destruktif terhadap data produksi.

Untuk setiap temuan, tulis tingkat risiko (Critical, High, Medium, Low), bukti pengujian, dampak, dan solusi. Perbaiki masalah yang terbukti, lalu jalankan kembali tes keamanannya. Jangan mengklaim aplikasi aman hanya karena RLS terlihat aktif.

### Gate 3: UI/UX & Accessibility Audit

Bertindak sebagai senior product designer yang berpengalaman merancang aplikasi keuangan premium. Prinsipnya: simple over complicated, clarity over decoration, consistency over novelty, dan useful information over unnecessary elements.

Periksa:

- Pengguna langsung memahami kondisi keuangannya saat membuka aplikasi.
- Mencatat transaksi mudah ditemukan dan diselesaikan.
- Informasi penting punya hierarki visual yang jelas.
- Jarak, ukuran font, alignment, dan kontras konsisten.
- Tampilan nyaman di layar kecil dan besar.
- Setiap tombol, input, dan elemen interaktif mudah digunakan.
- Aplikasi bisa dipakai dengan keyboard.
- Label dan struktur elemen dipahami screen reader.
- Warna bukan satu-satunya cara membedakan status.
- Aplikasi tetap nyaman saat ukuran teks diperbesar.
- Animasi mematuhi `prefers-reduced-motion`.
- Loading, empty, error, success, dan confirmation states.

Uji minimal pada lebar 390 px dan 1280 px. Laporkan maksimal lima masalah terpenting, dengan screenshot sebelum dan sesudah perbaikan. Jangan menambah dekorasi atau fitur baru. Utamakan memperbaiki atau menghapus hal yang mengganggu.

### Gate 4: Reliability & Performance Audit

Audit Nest dari sisi keandalan dan performa pada kondisi nyata.

Simulasikan:

- Koneksi internet lambat.
- Request Supabase gagal atau timeout.
- Sesi login kedaluwarsa.
- Tombol simpan ditekan berkali-kali.
- Pindah halaman ketika data masih dimuat.
- Data berhasil disimpan, tetapi respons server terlambat.
- Aplikasi dibuka di perangkat kedua setelah transaksi diubah.

Pastikan:

- Ada feedback yang jelas saat suatu tindakan sedang diproses.
- Kegagalan menyimpan tidak ditampilkan seolah-olah berhasil.
- Retry tidak menyebabkan transaksi ganda.
- Data tidak menjadi stale tanpa mekanisme pembaruan yang jelas.
- Error tidak membocorkan informasi sensitif.
- Query dan rendering tidak melakukan pekerjaan berulang yang tidak perlu.

Perbaiki hanya masalah yang benar-benar ditemukan. Jangan membangun sistem offline atau caching yang kompleks, karena belum termasuk versi pertama.

### Gate 5: Final Production Readiness Review

Bertindak sebagai senior engineer yang bertanggung jawab merilis Nest kepada publik.

Periksa:

- Build production berjalan tanpa error.
- Tidak ada error atau warning penting di browser console.
- Seluruh automated test dan end-to-end test lolos.
- Seluruh route bisa diakses, dan refresh browser tidak menghasilkan 404.
- Environment variables benar untuk development dan production.
- Tidak ada kredensial atau data keuangan pribadi di repository.
- Mode demo memakai data fiktif yang aman untuk publik.
- Ekspor CSV menghasilkan nominal, tanggal, dan transaksi yang benar.
- Hapus data benar-benar menghapus data milik pengguna yang memintanya.
- Loading, empty, error, dan success states sudah diperiksa.
- Tampilan mobile dan desktop sudah diuji kembali.
- README berisi cara menjalankan, konfigurasi environment, arsitektur singkat, screenshot, dan link demo.
- Tidak ada dependency dengan kerentanan yang diketahui.

Jangan menambahkan fitur baru. Fokus pada stabilitas, keamanan, dan kesiapan rilis.

Laporan akhir memisahkan empat hal:

1. Sudah lolos.
2. Masih bermasalah.
3. Risiko yang diketahui.
4. Hal yang sengaja belum dikerjakan.

## Mulai di laptop lain

1. [Buat repo kosong bernama nest](https://github.com/new?name=nest), tanpa README.
2. Pasang Node.js versi LTS dan Git kalau belum ada.
3. Jalankan perintah di bawah. Pakai email yang terdaftar di GitHub, karena commit dengan email lain tidak dihitung sebagai kontribusimu.
4. Unduh dokumen ini sebagai Markdown, lalu simpan di repo sebagai `docs/PRD.md`.
5. Buka Claude Code di folder itu dan tempel prompt di bawah.

```bash
git clone https://github.com/Chrisyesaya/nest.git
cd nest
git config user.name "Christopher Yesaya Susanto"
git config user.email "EMAIL_GITHUB_KAMU"
```

```text
Baca docs/PRD.md sampai selesai sebelum menulis kode.

Kerjakan Tahap 1 saja. Untuk setiap tugas:
- buat branch sendiri dengan commit kecil yang jelas
- jalankan build dan tes sebelum bilang selesai
- tunjukkan hasilnya ke saya sebelum lanjut ke tugas berikutnya

Ikuti bagian Tampilan dengan ketat: gaya aplikasi iPhone, bersih, satu warna aksen.
Ikuti Prinsip pengembangan dan Definition of done di PRD. Jangan menambah fitur di luar PRD. Kalau ada yang tidak jelas, tanya dulu.
```

Untuk tahap berikutnya, pakai prompt yang sama dan ganti nomor tahapnya.

## Prompt untuk memperbagus hasil

Pakai satu prompt dalam satu waktu, di tahap yang tertulis. Hasilnya lebih mudah dicek daripada satu permintaan besar.

### Sebelum Tahap 1: aturan tetap

```text
Buat CLAUDE.md dari docs/PRD.md, maksimal satu halaman. Isinya: perintah build dan tes, struktur folder, aturan warna dan huruf, aturan nominal dan tanggal, serta hal yang tidak boleh dilakukan. Salin bagian Prinsip pengembangan apa adanya. Tulis hanya aturan yang memengaruhi cara kamu menulis kode.
```

### Setiap quality gate

Ganti nomornya sesuai tabel di bagian Quality gates.

```text
Jalankan Quality Gate 1 dari docs/PRD.md. Periksa semua poinnya satu per satu, jangan ada yang dilewati. Untuk tiap poin, tulis lolos atau gagal beserta buktinya: nama tes, hasil perintah, atau screenshot. Kalau ada poin yang tidak bisa diuji, bilang tidak bisa diuji, jangan ditulis lolos. Tunjukkan temuannya ke saya dulu, baru perbaiki.
```

### Tahap 3, setiap satu layar selesai: kritik tampilan

```text
Buka layar ini di browser dengan lebar 390 px dan 1280 px, lalu ambil screenshot. Bandingkan dengan bagian Tampilan di PRD dan kebiasaan aplikasi bawaan iPhone. Sebutkan 5 hal yang paling mengganggu, urut dari yang terparah: jarak, ukuran huruf, perataan, kontras, atau elemen yang tidak perlu. Perbaiki, lalu tunjukkan screenshot sebelum dan sesudah. Utamakan menghapus daripada menambah.
```

### Akhir Tahap 3: gerakan

```text
Tambahkan gerakan hanya di tiga tempat: sheet Catat bisa ditarik turun untuk ditutup, angka jatah berubah halus setelah transaksi disimpan, dan baris yang dihapus menutup dengan rapi. Gerakannya harus bisa dipotong di tengah jalan dan mati saat reduce motion aktif. Jangan beri animasi masuk di setiap halaman.
```

### Tahap 5: pengguna baru

```text
Pakai aplikasi ini sebagai orang yang belum pernah melihatnya. Mulai dari halaman login, isi akun, catat tiga transaksi, lalu cari tahu ke mana uang paling banyak habis. Catat setiap saat kamu bingung, menunggu, atau salah tekan. Perbaiki tiga yang terparah tanpa menambah fitur.
```

### Tahap 5: siap dipajang

```text
Tulis README untuk recruiter yang membaca kurang dari satu menit. Urutannya: satu kalimat tentang Nest, link demo, screenshot, tiga keputusan teknis beserta alasannya, lalu cara menjalankan. Pakai hanya fakta dari kode dan PRD. Jangan mengarang jumlah pengguna atau hasil.
```
