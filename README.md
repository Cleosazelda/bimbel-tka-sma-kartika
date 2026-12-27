# Bimbel TKA

Web latihan TKA untuk siswa SMA Kartika XIX-1 Bandung. Next.js, Tailwind, dan Google Sheets sebagai database.

## Mencoba di laptop

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Tanpa pengaturan apa pun web berjalan dalam **mode contoh**: data diambil dari `data/contoh.json` dan hilang saat server dimulai ulang.

| Akun | Username | Kata sandi |
| --- | --- | --- |
| Siswa | `citra.xi2` | `contoh123` |
| Admin | `admin` | `contoh123` |

## Memasang di Vercel

1. Unggah folder ini ke repositori GitHub.
2. Di vercel.com pilih **Add New > Project**, pilih repositorinya, lalu **Deploy**. Web langsung jalan dalam mode contoh.
3. Hubungkan ke Google Sheets seperti di bawah, isi empat nilai di **Settings > Environment Variables**, lalu **Redeploy**.

## Menghubungkan Google Sheets

1. Unggah `Database Bimbel TKA.xlsx` ke Google Drive, buka, lalu pilih **File > Simpan sebagai Google Spreadsheet**.
2. Di console.cloud.google.com buat proyek, aktifkan **Google Sheets API**, buat **akun layanan**, lalu unduh kuncinya (JSON).
3. Bagikan spreadsheet ke alamat akun layanan itu sebagai **Editor**.
4. Salin `.env.example` menjadi `.env.local` dan isi keempat nilainya. Isi nilai yang sama di Vercel.
5. Buka `/api/cek`. Jika muncul `"terhubung": true`, sambungannya benar.
6. Masuk sebagai admin dan **segera ganti kata sandinya** di bagian Siswa. Hapus akun contoh dari lembar AKUN sebelum dipakai siswa asli.

Berkas JSON, `.env.local`, dan isi lembar AKUN tidak boleh masuk GitHub atau grup.

## Isi folder

| Folder | Isi |
| --- | --- |
| `app/api` | Semua yang dikerjakan server. Setiap folder satu alamat. |
| `app/globals.css` | Warna, huruf, tombol, dan bulatan. Ganti warna di bagian `:root`. |
| `komponen` | Layar siswa. |
| `komponen/admin` | Layar admin: topik, tautan, soal, siswa. |
| `lib/aturan.ts` | Aturan lulus, kunci topik, dan pudar. |
| `lib/soal.ts` | Tiga bentuk soal dan pembaca soal tempel. |
| `lib/sheets.ts` | Baca dan tulis Google Sheets. |
| `lib/gunung.ts` | Gunung 3D (WebGL). |

Nilai minimal, jumlah soal, dan target mingguan diubah di lembar PENGATURAN, bukan di kode.

## Menulis soal

Pangkat ditulis `x^2`, rumus di antara tanda dolar seperti `$\frac{1}{2}$`, huruf tebal `**begini**`, miring `*begini*`, garis bawah `__begini__`.
