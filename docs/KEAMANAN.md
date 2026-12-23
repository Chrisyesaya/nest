# Audit keamanan

23 Desember 2026. Diperiksa sebagai orang yang mencoba membuka data pengguna lain.

**Hasilnya:** tidak ada jalan yang ditemukan untuk membaca atau mengubah data orang lain. Tapi pengujiannya memakai PostgreSQL dan server tiruan di laptop, karena project Supabase dan login Google yang sungguhan belum ada. Bagian itu masih harus diuji, lihat [Yang belum terbukti](#yang-belum-terbukti).

## Bagaimana datanya dijaga

```mermaid
flowchart LR
  user[Browser] -- login Google, PKCE --> auth[Supabase Auth]
  auth -- token pengguna --> user
  user -- token + publishable key --> api[REST API]
  api --> rls{Row Level Security}
  rls -- baris miliknya saja --> db[(PostgreSQL)]
  demo[Mode demo dan tanpa akun] -.- none[Tidak pernah menghubungi server]
```

- **Yang menjaga adalah database, bukan tampilan.** Setiap tabel hanya mengembalikan dan menerima baris milik pengguna yang sedang masuk. Tampilan yang salah pun tidak bisa membocorkan data orang lain.
- **Transaksi tidak bisa menunjuk milik orang lain.** Foreign key-nya menyertakan `user_id`, jadi akun dan kategori orang lain ditolak database.
- **Di browser hanya ada publishable key,** yang memang boleh terlihat. Build berhenti kalau diberi key jenis lain.

## Yang diuji

| Percobaan | Hasil | Buktinya |
| --- | --- | --- |
| Membaca, mengubah, atau menghapus data pengguna lain | Ditolak | `supabase/schema.test.ts`, di PostgreSQL |
| Menyimpan data dengan `user_id` orang lain | Ditolak | sama |
| Memakai akun atau kategori orang lain di transaksi sendiri | Ditolak | sama |
| Menimpa transaksi orang lain dengan mengirim id yang sama | Ditolak | sama |
| Membuka tabel dan fungsi tanpa masuk | Ditolak | sama |
| Tabel baru yang lupa diberi Row Level Security | Tesnya gagal | sama |
| Memakai kode login curian di perangkat lain | Ditolak | `e2e/account.e2e.ts` |
| Memakai token perpanjangan yang lama | Ditolak | sama |
| Sesi rusak atau diubah di perangkat | Kembali ke halaman masuk | `e2e/rough.e2e.ts` |
| Keluar, termasuk saat offline atau selagi menyimpan | Sesi dan datanya hilang dari layar | `e2e/account.e2e.ts`, `e2e/rough.e2e.ts` |
| Demo saat ada sesi yang masih berlaku | Tidak ada satu pun permintaan ke server | `e2e/account.e2e.ts` |
| Memakai Nest tanpa akun | Tidak ada satu pun permintaan ke alamat lain | `e2e/device.e2e.ts` |
| Berkas cadangan yang rusak atau diubah | Ditolak seluruhnya, datanya tidak berubah | `src/finance/backup.test.ts`, `e2e/device.e2e.ts` |
| Tag HTML di catatan | Tampil sebagai teks | `e2e/rough.e2e.ts` |
| Secret key di kode, build, atau riwayat Git | Tidak ada | dicari di seluruh riwayat |
| Dependency dengan kerentanan yang diketahui | 0 | `npm audit` |

Header di `vercel.json` membatasi Nest hanya boleh menghubungi dirinya sendiri dan Supabase, dan tidak bisa ditampilkan di dalam situs lain. Tes browser memakai header yang sama. GitHub Pages tidak bisa mengatur header, jadi yang ditayangkan di sana tidak memakainya.

## Risiko yang tersisa

| Risiko | Tingkat | Penjelasan |
| --- | --- | --- |
| Pendaftaran lupa ditutup | Sedang | Orang lain bisa membuat akun di project-mu. Mereka hanya melihat datanya sendiri, tapi memakai jatah gratismu. `npm run check:server` memberi tahu kalau masih terbuka |
| Tidak ada cadangan otomatis | Sedang | Paket gratis Supabase tidak mencadangkan. Ekspor CSV sesekali |
| Tanpa akun: data tersimpan tanpa dikunci | Sedang | Siapa pun yang bisa membuka browsermu bisa melihatnya, begitu juga berkas cadangannya. Jangan dipakai di perangkat bersama |
| Tanpa akun: alamat yang dipakai bersama | Rendah | Halaman lain di `chrisyesaya.github.io` secara teknis bisa membaca data yang sama. Jangan menayangkan kode orang lain di alamat itu |
| Sesi tersimpan di browser | Rendah | Siapa pun yang memegang perangkatmu dalam keadaan terbuka bisa melihat datanya. Keluar dari perangkat bersama |
| Perubahan di dua perangkat | Rendah | Yang terakhir disimpan yang berlaku |

## Yang belum terbukti

- **Login lewat Google yang sungguhan.** Yang diuji adalah tiruannya, yang disusun dari kode sumber Supabase Auth versi 2.200.0. Alurnya lolos di sana, tapi pengaturan di Google Cloud dan Supabase baru bisa diperiksa setelah project-nya ada.
- **Aturan akses lewat API Supabase yang sungguhan.** Delapan tesnya sudah siap di `supabase/api.test.ts`, dan dilewati sampai project uji diisi. Caranya di [SAMBUNGKAN.md](SAMBUNGKAN.md) bagian 5.
