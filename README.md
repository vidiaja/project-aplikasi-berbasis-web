# WarungKu — Aplikasi Kasir & Laporan Penjualan

Tugas besar **aplikasi berbasis web**: sistem kasir (Point of Sale) sederhana untuk warung
yang dilengkapi manajemen produk, stok otomatis, cetak struk, dan laporan penjualan.

Dibangun dengan **Next.js 16 (App Router) + TypeScript + Prisma + SQLite**, dan dirancang
agar mudah dipindahkan ke PostgreSQL.

---

## 1. Fitur

| Modul | Fitur |
|-------|-------|
| Autentikasi | Login dengan email & password, sesi JWT di cookie httpOnly, role **Admin** dan **Kasir** |
| Dashboard | Pendapatan hari ini, jumlah transaksi, item terjual, stok menipis, grafik 7 hari |
| Produk | CRUD produk, pencarian nama/SKU, kategori, harga jual & modal, stok, status aktif |
| Kategori | CRUD kategori (khusus Admin) |
| Kasir (POS) | Pencarian produk, filter kategori, keranjang, diskon, hitung kembalian, validasi stok |
| Transaksi | Riwayat 100 transaksi terakhir, detail nota, cetak struk (print browser) |
| Laporan | Filter rentang tanggal, total pendapatan, item terjual, rata-rata, produk terlaris, grafik, export CSV (khusus Admin) |
| Keamanan | Setiap Server Action memverifikasi sesi & role, harga dihitung ulang di server (tidak percaya client) |

**Aturan bisnis penting:** stok hanya berkurang setelah transaksi berhasil disimpan. Proses
simpan transaksi dibungkus `prisma.$transaction`, sehingga jika stok kurang atau pembayaran
tidak cukup, seluruh perubahan dibatalkan (tidak ada stok minus / data setengah jadi).

---

## 2. Akun demo

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@warungku.id` | `admin123` |
| Kasir | `kasir@warungku.id` | `kasir123` |

Admin dapat mengakses semua menu. Kasir hanya melihat Dashboard, Kasir, Produk (read-only),
dan Transaksi.

---

## 3. Cara menjalankan

Prasyarat: **Node.js 20.9+** dan npm.

```bash
# 1. Install dependency
npm install

# 2. Siapkan environment (file .env sudah disertakan untuk demo)
#    Jika belum ada, copy dari .env.example
cp .env.example .env        # Windows: copy .env.example .env

# 3. Buat database & isi data awal
npx prisma generate
npx prisma db push
npm run db:seed

# 4. Jalankan
npm run dev
```

Buka **http://localhost:3000**, lalu login dengan akun demo di atas.

> Data contoh berisi 20 produk, 5 kategori, dan transaksi 7 hari terakhir agar dashboard
> dan grafik tidak kosong saat presentasi.

### Script npm

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Jalankan server development |
| `npm run dev:clean` | Hapus cache `.next` lalu jalankan server (solusi error EPERM) |
| `npm run build` | Build produksi |
| `npm run start` | Jalankan hasil build |
| `npm run db:push` | Sinkronkan schema Prisma ke database |
| `npm run db:seed` | Isi data awal |
| `npm run db:reset` | Hapus database, buat ulang, lalu seed |

---

## 4. Struktur folder

```
prisma/
  schema.prisma          # Model database
  seed.ts                # Data awal (user, kategori, produk, transaksi contoh)
src/
  app/
    actions/             # Server Actions: auth, produk, kategori, transaksi
    (app)/               # Halaman yang wajib login (layout + sidebar)
      dashboard/
      products/
      categories/
      pos/
      transactions/[id]/
      reports/
    login/
    reports/export/      # Route Handler export CSV
  components/            # AppShell, grafik, tombol konfirmasi
  lib/                   # Prisma client, auth/sesi, format Rupiah & tanggal
docs/
  dokumentasi.md         # Use case, ERD, alur transaksi, skenario uji
```

---

## 5. Deploy ke Vercel (online, bisa dibuka dari HP)

Aplikasi memakai **dua database**:

| Lingkungan | Database | Kegunaan |
|------------|----------|----------|
| Laptop (`npm run dev`) | SQLite `prisma/dev.db` | Demo offline, tanpa internet |
| Vercel (online) | PostgreSQL Neon | Bisa dibuka dari HP |

File schema untuk produksi terpisah: `prisma/schema.postgres.prisma`
(isinya sama, hanya `provider = "postgresql"`).

### 5.1 Siapkan database Neon

1. Daftar di [neon.tech](https://neon.tech) dengan akun GitHub.
2. Create project → region **Singapore** → aktifkan hanya **Postgres database**.
3. Buka **Connect** → matikan **Connection pooling** → copy connection string.
4. Hapus parameter `&channel_binding=require` bila ada.

### 5.2 Isi data awal ke Neon (dari laptop)

```powershell
$env:DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"
npx prisma db push --schema prisma/schema.postgres.prisma
npx prisma generate --schema prisma/schema.postgres.prisma
npx tsx prisma/seed.ts
npx prisma generate   # kembalikan client ke SQLite untuk lokal
```

### 5.3 Deploy

1. Push repo ke GitHub.
2. Di Vercel: **Add New → Project → Import** repo.
3. Isi **Environment Variables**:
   | Name | Value |
   |------|-------|
   | `DATABASE_URL` | connection string Neon |
   | `AUTH_SECRET` | string acak panjang |
4. Deploy. `vercel.json` sudah mengatur build memakai schema PostgreSQL.

### 5.4 Setelah deploy

- Buka URL `https://<project>.vercel.app` dari HP.
- Login dengan akun demo yang sama.
- Setiap `git push` → Vercel build & deploy otomatis.

> Catatan: Neon free tier menidurkan database setelah beberapa menit tidak aktif.
> Request pertama bisa terasa 1–2 detik lebih lambat. Itu normal.

---

## 6. Troubleshooting

### `EPERM: operation not permitted, unlink '.next\...'`

Penyebab: server dev sebelumnya berhenti tidak normal (misalnya terminal ditutup paksa),
sehingga ada file cache `.next` yang masih terkunci.

Solusi:

1. Pastikan tidak ada terminal/proses lain yang menjalankan `npm run dev`.
2. Jalankan:
   ```bash
   npm run dev:clean
   ```

### Port 3000 sudah dipakai

```powershell
netstat -ano | findstr :3000
taskkill /PID <PID> /T /F
```

### Warning `Watchpack Error ... 'D:\System Volume Information'`

Warning ini tidak berbahaya dan tidak memengaruhi aplikasi. Muncul karena Next.js
memindai direktori drive; bisa diabaikan.

---

## 7. Catatan untuk presentasi

1. Login sebagai **admin** → tunjukkan dashboard dan grafik.
2. Buka **Kasir** → pilih 2–3 produk → isi uang → proses → tunjukkan struk.
3. Buka **Produk** → tunjukkan stok berkurang otomatis.
4. Buka **Laporan** → filter tanggal → export CSV.
5. Logout, login sebagai **kasir** → tunjukkan menu Kategori/Laporan hilang dan
   akses langsung `/reports` dialihkan ke dashboard.
6. Siapkan **video demo 2 menit** sebagai cadangan jika laptop bermasalah.
