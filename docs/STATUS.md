# Status Nest

23 Desember 2026.

| Bagian | Status |
| --- | --- |
| Hitungan jatah, saldo, anggaran, dan laporan | Selesai. Dicocokkan dengan penghitung kedua, lihat [AUDIT-KEUANGAN.md](AUDIT-KEUANGAN.md) |
| Pemakaian tanpa akun dan demo | Selesai, teruji di Chrome |
| Cadangan, pemulihan, dan data yang rusak | Selesai, teruji di Chrome |
| Tanpa internet | Selesai untuk demo dan tanpa akun |
| Akun Google dan Supabase | Teruji dengan server tiruan dan PostgreSQL. **Belum pernah disambungkan ke project sungguhan** |
| Memindahkan data tanpa akun ke akun | Sengaja tidak ada |
| HP fisik, Safari, dan Firefox | **Belum diuji** |

## Hasil uji

| Jenis | Hasil |
| --- | --- |
| Hitungan, cadangan, skema, dan aturan akses | 276 lolos. 8 dilewati karena butuh project Supabase khusus uji |
| Browser, Chrome di 390 px dan 1280 px | 178 tes, dijalankan GitHub Actions di tiap perubahan |
| 10.000 transaksi, Chrome di laptop | Membuka 0,13 detik, menyimpan 0,09 detik, mencari 0,04 detik |
| Dependency dengan kerentanan yang diketahui | 0, `npm audit` |

## Berikutnya

1. Coba di HP Android dan iPhone sungguhan, terutama setelah dipasang ke layar utama.
2. Dengarkan pemakai pertama: apakah formulir awalnya langsung dipahami.
3. Target tabungan, transaksi berulang, dan pengingat tagihan, sesuai PRD. Belum dimulai.

## Tentang riwayat commit

Repo publik ini berisi semua commit dari repo kerja yang privat, dengan penulis, tanggal, pesan, dan isi yang sama. Yang diganti hanya alamat email penulisnya, menjadi alamat anonim GitHub milik orang yang sama. Pull request 1 sampai 13 yang disebut di pesan merge ada di repo privat itu, jadi tidak bisa dibuka dari sini.
