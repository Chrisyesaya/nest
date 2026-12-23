# Audit hitungan uang

23 Desember 2026. Pertanyaannya: apakah semua angka di layar benar, sampai rupiah terakhir, dalam keadaan apa pun?

**Hasilnya:** tidak ada rumus yang salah, dan tidak ada rumus yang diubah. Yang ditemukan dua kesalahan di luar rumus: angka yang benar dihitung dari data yang sudah lama, dan angka yang benar ditampilkan salah oleh browser.

## Cara memeriksanya

1. **Dihitung dua kali dengan cara berbeda.** `src/finance/audit.test.ts` menulis ulang aturan PRD sepolos mungkin tanpa memakai satu pun fungsi aplikasi, lalu mencocokkannya pada 9.000 set data acak. Kesalahan yang sama hanya lolos kalau dibuat dua kali dengan cara yang berbeda.
2. **Aturan yang tidak boleh dilanggar.** `invariants.test.ts` memeriksa hal seperti "transfer tidak mengubah total saldo" dan "belanja sebesar jatah tiap hari menghabiskan anggaran, tepat".
3. **Cerita yang dihitung dengan tangan.** `e2e/story.e2e.ts` menjalani dua periode gajian di HP dan laptop. Angka yang diharapkan ditulis sebagai hitungan di komentarnya.
4. **Tesnya sendiri diuji.** 18 kerusakan dimasukkan ke rumus satu per satu, misalnya pembulatan ke atas atau transaksi besok ikut dihitung. Semuanya tertangkap.

## Yang diperiksa

| Yang harus selalu benar | Hasil |
| --- | --- |
| Saldo akun sama dengan saldo awal ditambah semua transaksi sampai hari ini | Lolos |
| Transfer tidak mengubah total saldo, jatah, Laporan, dan Anggaran | Lolos |
| Mengubah atau menghapus transaksi memperbarui semua angka terkait | Lolos |
| Transaksi yang terkirim dua kali tetap satu | Lolos, juga kalau balasan server hilang setelah datanya tersimpan |
| Transaksi bertanggal besok belum memengaruhi apa pun | Lolos |
| Batas yang diubah di tengah periode langsung konsisten | Lolos |
| Pergantian bulan, tahun, tahun kabisat, dan gajian tanggal 31 | Lolos |
| Tanggal tidak bergeser karena zona waktu | Lolos |
| Tidak ada pecahan atau angka yang kehilangan ketelitian | Lolos sampai Rp9 kuadriliun, dibatasi juga di database |
| Laporan, Transaksi, Anggaran, dan CSV saling cocok | Lolos |

## Yang ditemukan dan diperbaiki

### Saldo dicocokkan dengan data yang sudah lama

Risiko: tinggi, karena saldonya salah tanpa ada tanda.

Contohnya, transaksi Rp100.000 dicatat di HP, lalu saldo dicocokkan di laptop yang layarnya belum diperbarui. Saldo menjadi Rp4.800.000 padahal pengguna mengetik Rp4.900.000. Sekarang saldo dicocokkan dengan data terbaru dari server. Kalau server tidak terjangkau, tidak ada yang disimpan.

Tesnya: "saldo yang dicocokkan tetap tepat walaupun ada transaksi baru dari HP yang belum terlihat".

### Terjemahan Chrome membekukan angka

Risiko: sedang. Hanya terjadi kalau halamannya diterjemahkan otomatis, misalnya di HP berbahasa Inggris.

Setelah diterjemahkan, "sisa Rp547.000" tidak berubah lagi walaupun sisanya sudah Rp222.000. Teks yang disambung dari beberapa potong sekarang ditulis utuh, dan aturannya masuk ke CLAUDE.md.

Tesnya: `e2e/translated.e2e.ts`, yang membandingkan isi semua layar dengan dan tanpa terjemahan.

## Yang perlu diketahui

- Laporan memakai bulan kalender, sedangkan Anggaran memakai periode gajian. Angkanya memang bisa berbeda, sesuai PRD.
- Saldo dan jatah dihitung di perangkat setiap kali dibuka. Dengan 20.000 transaksi selama 10 tahun, jatahnya selesai di bawah 50 milidetik di laptop ini, dan tesnya gagal kalau lebih lama.
- Kalau dua perangkat mengubah transaksi yang sama, yang terakhir disimpan yang berlaku.
