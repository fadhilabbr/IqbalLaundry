# ✦ Iqbal Laundry

Aplikasi web frontend **Iqbal Laundry** dibangun menggunakan **Next.js 16 (App Router + Turbopack + React Compiler)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, serta **React Hook Form + Zod v4**.

Seluruh persistensi data aplikasi berada pada **REST API Backend (`/api/v1`)** yang diakses melalui `NEXT_PUBLIC_API_URL` menggunakan cookie autentikasi (`credentials: 'include'`) serta integrasi pembayaran **Midtrans Snap** dan **Tunai/COD**. Penyimpanan browser (`localStorage` / `sessionStorage` pada key `iqbal_laundry_auth_user`) hanya dipakai sebagai cache profil sesi UI klien sesuai pilihan *Ingat saya* (`remember_me`).

## Rute Halaman & Fitur

| Rute | Role | Deskripsi |
| :--- | :--- | :--- |
| `/` | Publik | Mengarahkan otomatis ke `/dashboard`. |
| `/dashboard` | Publik / Tamu & Member | Portal Pelanggan — melihat katalog layanan dari backend (`GET /layanan`), pemesanan antar-jemput dengan alamat & koordinat Google Maps, pilihan pembayaran online (**Midtrans Snap**) atau **Tunai/COD**, lanjut/ulang bayar pada pelacakan pesanan, serta pelacakan status pesanan tamu (`POST /pesanan/lacak`). |
| `/pesanan/[id]` | Publik / Terautentikasi | Halaman callback selesai pembayaran Midtrans (`Callbacks.Finish`), menampilkan ringkasan tagihan, sinkronisasi status Midtrans otomatis untuk akun login, verifikasi cepat nomor WhatsApp untuk tamu, serta opsi lanjut/ulang bayar Midtrans. |
| `/login` | Publik | Halaman masuk menggunakan email & password dengan opsi *Ingat saya*, tab pendaftaran member baru (`/login?mode=register`), dan pengalihan otomatis sesuai peran (`admin`, `kurir`, `user`). |
| `/member` | `user` | Portal Member — ringkasan beranda, riwayat pesanan & cetak/simpan invoice, tombol bayar/ulang Midtrans & sinkronisasi status pembayaran, daftar voucher aktif dari backend, serta pembaruan profil & koordinat alamat Google Maps. |
| `/kurir` | `kurir` | Portal Kurir — jadwal & daftar tugas harian, pratinjau rute Google Maps, toggle status aktif siaga, pembaruan status pesanan (`dijemput`, `sedang_diantar`, `selesai`) beserta catatan dan unggah foto bukti, serta profil kurir. |
| `/admin` | `admin` | Admin Panel — kelola order masuk (filter status, paginasi, penugasan kurir jemput/antar, pembaruan status, konfirmasi pembayaran kasir `tunai_counter`/`cod`, serta sinkronisasi status Midtrans), CRUD katalog layanan & tarif, pencatatan pengeluaran & ringkasan logistik bulanan, serta laporan keuangan bulanan. |

## Arsitektur Autentikasi & Integrasi API

- **HTTP Client (`src/lib/api/client.ts`)**: Semua permintaan ke backend diarahkan ke `${NEXT_PUBLIC_API_URL}/api/v1` dengan `credentials: 'include'` agar cookie `access_token`, `refresh_token`, dan `role` terkirim otomatis.
- **Auto Refresh Token**: Ketika respons mengembalikan `401 Unauthorized`, wrapper secara otomatis mencoba memperbarui sesi melalui `POST /api/v1/auth/refresh` menggunakan mekanisme antrean tunggal (*single-flight*) agar tidak memicu refresh ganda, lalu mengulang request awal sebelum memicu handler sesi berakhir.
- **Proteksi Rute Dua Lapis**:
  1. `src/proxy.ts` — memeriksa cookie `role` serta keberadaan token di layer proxy Next.js 16 untuk mengarahkan pengguna ke `/login` atau portal sesuai perannya.
  2. `src/components/providers/RoleGuard.tsx` — melakukan verifikasi status sesi dan role di sisi klien sebelum merender halaman terproteksi (`/member`, `/kurir`, `/admin`).
- **Modul API (`src/lib/api/`)**: Terorganisasi per domain: `auth`, `layanan`, `pesanan`, `transaksi`, `kurir`, `pelanggan`, `voucher`, `pengeluaran`, dan `laporan`.

## Konfigurasi Environment

Salin [`.env.example`](./.env.example) menjadi `.env.local`, lalu sesuaikan nilainya:

```bash
cp .env.example .env.local
```

| Variabel | Keterangan | Default |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Base URL server REST API backend | `http://localhost:8080` |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | Override opsional Client Key Midtrans. Jika dikosongkan, frontend otomatis mengambil `client_key` dan `snap_js_url` dari endpoint backend `GET /api/v1/transaksi/midtrans/config` (atau fallback membuka `snap_url` di tab baru jika belum tersedia). | *(kosong — otomatis dari backend)* |
| `NEXT_PUBLIC_MIDTRANS_SNAP_URL` | Override opsional URL skrip Snap.js Midtrans (Sandbox/Production) | `https://app.sandbox.midtrans.com/snap/snap.js` |

> **Catatan Akun Pengguna:** Akun dengan peran `admin`, `kurir`, dan `user` mengikuti data pengguna yang tersedia pada database/seed backend. Akun member baru (`user`) juga dapat didaftarkan langsung melalui halaman `/login?mode=register`.

## Menjalankan Secara Lokal

Pastikan server backend sudah berjalan pada alamat yang diatur di `NEXT_PUBLIC_API_URL`, lalu jalankan:

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser Anda.

## Perintah Produksi & Quality Check

```bash
npm run lint
npm run build
npm run start
```

## Deploy ke Vercel

1. Push repositori ini ke GitHub/GitLab/Bitbucket.
2. Impor proyek di [Vercel Dashboard](https://vercel.com/new) (preset framework akan terdeteksi otomatis sebagai **Next.js** dengan perintah build `npm run build`).
3. Atur Environment Variables (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, dan `NEXT_PUBLIC_MIDTRANS_SNAP_URL`) di **Project Settings → Environment Variables**.
4. Klik **Deploy**.

## Catatan Dokumentasi API

Dokumen [API_CONTRACT.md](./API_CONTRACT.md) merupakan draft awal diskusi kontrak API sebelum integrasi final. Implementasi endpoint dan struktur payload aktual yang dikonsumsi oleh frontend mengacu pada modul-modul di direktori [`src/lib/api/`](./src/lib/api).
