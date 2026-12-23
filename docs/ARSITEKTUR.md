# Arsitektur Nest

Aplikasi web statis. Tanpa akun, datanya tersimpan di browser. Dengan akun, aplikasinya berbicara langsung dengan Supabase. Tidak ada server sendiri yang harus dirawat.

```mermaid
flowchart TB
  subgraph browser [Browser]
    pages[Layar<br/>pages, components] --> finance[Hitungan uang<br/>finance]
    pages --> store{Store}
    store --> demo[DemoStore<br/>hanya di memori]
    store --> device[DeviceStore<br/>IndexedDB]
    store --> account[AccountStore<br/>TanStack Query]
    demo --> finance
    device --> finance
    account --> finance
    account --> server[server]
    worker[Service worker<br/>hanya kerangka aplikasi]
  end
  server --> auth[Supabase Auth<br/>login Google]
  server --> api[REST API]
  api --> db[(PostgreSQL<br/>Row Level Security)]
```

## Aturan yang dijaga

- **`src/finance` tidak mengenal React maupun Supabase.** Semua angka di layar berasal dari sana, jadi satu aturan cukup diuji di satu tempat.
- **`src/server` satu-satunya yang mengenal Supabase,** dan dimuat terpisah. Demo tidak pernah menjalankannya, dan versi tanpa akun tidak memuatnya sama sekali.
- **Layar tidak tahu sedang memakai data yang mana.** `DemoStore`, `DeviceStore`, dan `AccountStore` memberi bentuk yang sama, dan ketiganya mengubah data dengan fungsi yang sama dari `finance/changes`.
- **Saldo tidak disimpan.** Dihitung dari saldo awal dan transaksi, jadi tidak ada dua angka yang bisa berselisih.

## Yang terjadi saat transaksi disimpan

1. Formulir dibuka, dan id transaksinya langsung dibuat di perangkat.
2. Tombol Simpan terkunci, dan datanya dikirim. Layar belum berubah.
3. Server menerima, baru layarnya berubah dan jatahnya dihitung ulang.
4. Kalau gagal, isiannya tetap ada. Mencoba lagi memakai id yang sama, jadi database menolak kalau yang pertama ternyata sudah tersimpan.

Menunggu server terasa sedikit lebih lambat daripada mengubah layar duluan. Untuk catatan uang, angka yang sempat muncul lalu hilang lagi lebih buruk daripada menunggu sebentar.

## Tanpa akun

Kalau dibangun tanpa alamat Supabase, alamat utamanya memakai `DeviceStore`. Itu yang ditayangkan untuk umum.

- Semua data disimpan sebagai satu catatan di IndexedDB. Membaca, mengubah, dan menulisnya terjadi dalam satu transaksi, jadi dua tab tidak saling menimpa dan tidak ada yang tersimpan setengah.
- Sebelum ditulis, datanya diperiksa `finance/backup` dengan aturan yang sama dengan database: nominal, tanggal, dan akun yang ditunjuk harus sah. Berkas cadangan melewati pemeriksaan yang sama.
- Memulihkan cadangan mengganti semuanya, bukan menggabungkan. Menggabungkan dua catatan uang bisa menggandakan transaksi tanpa terlihat.

## Keputusan dan alasannya

| Keputusan | Alasan | Yang dikorbankan |
| --- | --- | --- |
| Aturan akses di database | Berlaku untuk semua jalan masuk, termasuk orang yang memanggil API-nya langsung | Tiap tabel baru wajib punya aturan dan tesnya |
| Semua transaksi dimuat ke perangkat | Jatah, laporan, dan pencarian langsung jadi tanpa menunggu server | Yang diunduh bertambah seiring waktu. Dengan 20.000 transaksi hitungannya masih di bawah 50 milidetik |
| Tanpa akun, bukan akun bersama | Orang bisa langsung memakainya, dan tidak ada data keuangan orang lain yang harus dijaga | Datanya hanya di satu browser. Cadangannya harus diunduh sendiri |
| Dengan akun, mencatat butuh internet | Catatan offline di beberapa perangkat butuh aturan menggabungkan yang rumit, dan kalau salah, uangnya yang salah | Tidak bisa mencatat di tempat tanpa sinyal |
| Versi baru menunggu disetujui | Layar yang sedang dipakai tidak berganti di tengah jalan | Perlu satu ketukan |
| Halaman yang dipasang hanya menyimpan kerangkanya | Data keuangan tidak tertinggal di penyimpanan service worker | Tanpa internet, akun sungguhan hanya menampilkan pesan |

## Masalah yang paling sulit

### Saldo yang salah tanpa tanda

Mencocokkan saldo berarti mengubah saldo awal supaya hasilnya sama dengan yang diketik. Kalau layarnya belum memuat transaksi terbaru dari HP, selisihnya dihitung dari data lama, dan saldonya meleset tanpa ada yang terlihat aneh.

Ketahuan dari cerita dua perangkat di `e2e/story.e2e.ts`. Sekarang data terbaru dimuat dulu, dan kalau gagal, tidak ada yang disimpan.

### Tombol yang mati karena terlalu cepat

Kembali ditekan dua kali, lalu Catat ditekan lagi dalam sepertiga detik. Tekanan kedua membuat browser menutup dialognya sendiri tanpa memberi tahu React, dan sheet-nya tidak pernah muncul lagi. Dialog yang ditutup browser sekarang dilepas seluruhnya, jadi yang berikutnya mulai dari awal.

### Yang hanya terlihat di HP sungguhan

Di jendela 390 px di laptop semuanya tampak benar. Di Chrome Android, keyboard menutupi nominal dan tombol Simpan, mengetik cepat di pencarian kehilangan huruf, dan terjemahan otomatis membekukan angka. Ketiganya sekarang punya tes yang meniru keadaannya.
