# Privasi

Nest bisa dipakai dengan dua cara, dan datanya disimpan di tempat yang berbeda.

## Tanpa akun

Ini yang ada di [chrisyesaya.github.io/nest](https://chrisyesaya.github.io/nest/).

| Data | Disimpan di | Dikirim ke |
| --- | --- | --- |
| Saldo, transaksi, kategori, tanggal gajian | IndexedDB di browsermu | Tidak dikirim |
| Berkas cadangan dan CSV | Folder unduhanmu | Tidak dikirim |
| Aplikasinya sendiri: halaman, gambar, huruf | Service worker, supaya jalan tanpa internet | Diunduh dari GitHub Pages |

Tidak ada iklan, analitik, atau pelacak. Tes browsernya gagal kalau ada satu saja permintaan ke alamat lain. Seperti situs apa pun, penyedia halamannya, yaitu GitHub, bisa mencatat alamat IP yang membuka halamannya. Catatan keuanganmu tidak ikut ke sana.

**Yang perlu kamu jaga:**

- Datanya tidak dikunci. Siapa pun yang bisa membuka browsermu bisa melihatnya, begitu juga berkas cadangannya.
- Safari, dan semua browser di iPhone, menghapus data situs yang seminggu tidak dibuka. Nest yang dipasang ke layar utama tidak ikut dihapus, tapi datanya terpisah dari yang di Safari. Jadi pasang dulu, lalu mulai mencatat di sana. Yang sudah telanjur mencatat di Safari: cadangkan, pasang, lalu pulihkan.
- Menghapus data browser atau kehilangan perangkat berarti kehilangan catatannya. Yang tersisa hanya cadangan yang kamu simpan di tempat lain.

**Menghapusnya:** Pengaturan, Hapus semua data. Berkas yang sudah diunduh dihapus sendiri.

## Dengan akun

Hanya kalau kamu memasang Nest sendiri dan menyambungkannya ke Supabase milikmu, lihat [SAMBUNGKAN.md](SAMBUNGKAN.md). Nama, email, dan alamat foto dari Google, serta semua catatan di atas, disimpan di project Supabase itu. Sesinya disimpan di browser. Aturan aksesnya ada di [KEAMANAN.md](KEAMANAN.md).

Datamu yang tersimpan tanpa akun tidak pernah dipindahkan ke akun.

## Demo

Datanya fiktif, hanya ada di memori halaman, dan terpisah dari datamu.
