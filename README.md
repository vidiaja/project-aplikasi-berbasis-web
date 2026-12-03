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

## 5. Pindah ke PostgreSQL

Schema sudah kompatibel dengan PostgreSQL. Untuk beralih:

1. Ubah `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Ubah `.env`:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/warungku"
   ```
3. Jalankan ulang:
   ```bash
   npx prisma migrate dev --name init
   npm run db:seed
   ```

> SQLite dipakai saat development agar tidak perlu instalasi server database dan
> dijamin jalan saat demo di laptop mana pun.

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
