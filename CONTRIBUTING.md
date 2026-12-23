# Ikut mengerjakan Nest

Nest sengaja sederhana: satu pertanyaan, yaitu berapa uang yang masih aman dipakai hari ini. Untuk fitur baru, buka Issue dulu dan jelaskan masalah penggunanya. Yang tidak masuk versi pertama ada di [docs/PRD.md](docs/PRD.md).

## Menjalankan

Butuh Node.js 22.22 atau lebih baru, dan Chrome untuk tes browser. Tidak perlu akun apa pun.

```
npm install
npm run dev
```

## Sebelum mengirim pull request

```
npm test
npm run build
npm run test:e2e
```

- Satu pull request untuk satu masalah. Tulis masalahnya, pendekatannya, dan cara mengujinya.
- Perbaikan bug membawa tes yang gagal tanpa perbaikannya.
- Hitungan uang ada di `src/finance`, tanpa React, dan punya tes di berkas sebelahnya. Rumus di PRD tidak diubah tanpa menjelaskan masalahnya dulu.
- Nominal selalu bilangan bulat rupiah, dan tanggal selalu tanggal kalender di perangkat pengguna.
- Jangan pernah memakai data keuangan asli di tes, tangkapan layar, atau Issue.

Aturan tampilan dan susunan kodenya ada di [CLAUDE.md](CLAUDE.md) dan [docs/ARSITEKTUR.md](docs/ARSITEKTUR.md).
