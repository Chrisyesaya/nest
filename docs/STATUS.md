# Status Nest

24 Desember 2026.

| Bagian | Status |
| --- | --- |
| Hitungan jatah, saldo, anggaran, dan laporan | Selesai. Dicocokkan dengan penghitung kedua, lihat [AUDIT-KEUANGAN.md](AUDIT-KEUANGAN.md) |
| Pemakaian tanpa akun dan demo | Selesai, teruji di Chrome |
| Cadangan, pemulihan, dan data yang rusak | Selesai, teruji di Chrome |
| Peringatan di Safari, yang menghapus data situs setelah seminggu tidak dibuka | Selesai, teruji di Chrome yang mengaku Safari. **Belum dicoba di Safari sungguhan** |
| Tanpa internet | Selesai untuk demo dan tanpa akun |
| Akun Google dan Supabase | Teruji dengan server tiruan dan PostgreSQL. **Belum pernah disambungkan ke project sungguhan** |
| Memindahkan data tanpa akun ke akun | Sengaja tidak ada |
| HP fisik, Safari, dan Firefox | **Belum diuji** |

## Hasil uji

| Jenis | Hasil |
| --- | --- |
| Hitungan, cadangan, skema, dan aturan akses | 276 lolos. 8 dilewati karena butuh project Supabase khusus uji |
| Browser, Chrome di 390 px dan 1280 px | 182 tes, dijalankan GitHub Actions di tiap perubahan |
| 10.000 transaksi, Chrome di laptop | Membuka 0,13 detik, menyimpan 0,09 detik, mencari 0,04 detik |
| Chrome dimatikan paksa tepat setelah menyimpan, 5 kali | Semua catatan tetap ada |
| 4 tab menyimpan serentak, 5 putaran | 20 dari 20 tersimpan |
| 10.000 transaksi acak dipulihkan dari berkas | Total saldo dan jatahnya sama dengan hitungan terpisah, dan cadangannya kembali persis sama |
| Dependency dengan kerentanan yang diketahui | 0, `npm audit` |

## Berikutnya

1. Coba di HP Android dan iPhone sungguhan: pasang ke layar utama, unduh cadangan, lalu pulihkan.
2. Dengarkan pemakai pertama: apakah formulir awalnya langsung dipahami.
3. Target tabungan, transaksi berulang, dan pengingat tagihan, sesuai PRD. Belum dimulai.

## Tentang riwayat commit

Repo publik ini berisi semua commit dari repo kerja yang privat, dengan penulis, tanggal, pesan, dan isi yang sama. Yang diganti hanya alamat email penulisnya, menjadi alamat anonim GitHub milik orang yang sama. Pull request 1 sampai 13 yang disebut di pesan merge ada di repo privat itu, jadi tidak bisa dibuka dari sini.
