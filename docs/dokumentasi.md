# Dokumentasi Sistem — WarungKu

Dokumen ini melengkapi laporan tugas: use case, ERD, alur transaksi, dan skenario pengujian.

---

## 1. Use Case

**Aktor:** Admin dan Kasir. Kasir merupakan spesialisasi Admin dengan hak terbatas.

```mermaid
flowchart LR
    A[Admin] --> U1(Login / Logout)
    A --> U2(Kelola Produk)
    A --> U3(Kelola Kategori)
    A --> U4(Melihat Dashboard)
    A --> U5(Memproses Transaksi)
    A --> U6(Melihat Riwayat & Cetak Struk)
    A --> U7(Melihat & Export Laporan)

    K[Kasir] --> U1
    K --> U4
    K --> U5
    K --> U6
    K --> U8(Melihat Daftar Produk)
```

| Kode | Use Case | Admin | Kasir |
|------|----------|:-----:|:-----:|
| U1 | Login / Logout | ✓ | ✓ |
| U2 | Kelola produk (tambah, ubah, hapus/nonaktif) | ✓ | – |
| U3 | Kelola kategori | ✓ | – |
| U4 | Melihat dashboard | ✓ | ✓ |
| U5 | Memproses transaksi di kasir | ✓ | ✓ |
| U6 | Melihat riwayat & mencetak struk | ✓ | ✓ |
| U7 | Melihat & export laporan | ✓ | – |
| U8 | Melihat daftar produk | ✓ | ✓ |

---

## 2. ERD (Entity Relationship Diagram)

```mermaid
erDiagram
    USER ||--o{ TRANSACTION : "mencatat"
    CATEGORY ||--o{ PRODUCT : "mengelompokkan"
    PRODUCT ||--o{ TRANSACTION_ITEM : "dijual pada"
    TRANSACTION ||--|{ TRANSACTION_ITEM : "berisi"

    USER {
        string id PK
        string name
        string email UK
        string passwordHash
        string role "ADMIN | KASIR"
        datetime createdAt
    }

    CATEGORY {
        string id PK
        string name UK
    }

    PRODUCT {
        string id PK
        string name
        string sku UK
        int price "harga jual"
        int cost "harga modal"
        int stock
        boolean isActive
        string categoryId FK
        datetime createdAt
    }

    TRANSACTION {
        string id PK
        string invoiceNo UK
        string userId FK
        int subtotal
        int discount
        int total
        int paid
        int change
        datetime createdAt
    }

    TRANSACTION_ITEM {
        string id PK
        string transactionId FK
        string productId FK
        string name "snapshot nama produk"
        int price "snapshot harga"
        int qty
        int subtotal
    }
```

**Catatan desain:**

- `TransactionItem` menyimpan **salinan** nama dan harga produk. Tujuannya agar nota lama
  tidak berubah ketika harga produk diperbarui.
- Produk yang sudah pernah terjual tidak dihapus permanen, melainkan dinonaktifkan
  (`isActive = false`) agar relasi riwayat transaksi tetap utuh.
- Semua nominal disimpan sebagai bilangan bulat Rupiah (tanpa desimal).

---

## 3. Alur Proses Transaksi

```mermaid
sequenceDiagram
    actor Kasir
    participant UI as Halaman Kasir
    participant SA as Server Action
    participant DB as Database

    Kasir->>UI: Pilih produk & atur jumlah
    UI->>UI: Hitung subtotal, diskon, total, kembalian
    Kasir->>UI: Klik "Proses pembayaran"
    UI->>SA: createTransaction(items, discount, paid)
    SA->>SA: Validasi sesi login
    SA->>DB: BEGIN TRANSACTION
    SA->>DB: Ambil produk & cek stok
    alt stok kurang / bayar kurang
        SA->>DB: ROLLBACK
        SA-->>UI: { ok: false, error }
        UI-->>Kasir: Tampilkan pesan error
    else valid
        SA->>DB: INSERT transaksi + item
        SA->>DB: UPDATE stok (decrement)
        SA->>DB: COMMIT
        SA-->>UI: { ok: true, id }
        UI->>Kasir: Buka halaman struk
    end
```

---

## 4. Hak Akses

| Halaman / Aksi | Admin | Kasir |
|----------------|:-----:|:-----:|
| `/dashboard` | ✓ | ✓ |
| `/pos` | ✓ | ✓ |
| `/products` (lihat) | ✓ | ✓ |
| `/products` (tambah/ubah/hapus) | ✓ | ✗ |
| `/categories` | ✓ | ✗ (redirect ke dashboard) |
| `/transactions` | ✓ | ✓ |
| `/reports` | ✓ | ✗ (redirect ke dashboard) |
| `/reports/export` | ✓ | ✗ (HTTP 401) |

Pengecekan dilakukan di **layout server** (`requireUser`) dan di **setiap Server Action**
(`requireAdmin`), bukan hanya menyembunyikan menu.

---

## 5. Skenario Pengujian

| No | Skenario | Langkah | Hasil yang diharapkan | Status |
|----|----------|---------|------------------------|--------|
| TC-01 | Login valid | Masukkan email & password benar | Masuk ke dashboard | ✅ |
| TC-02 | Login salah | Password salah | Pesan "Email atau password salah" | ✅ |
| TC-03 | Proteksi halaman | Buka `/dashboard` tanpa login | Dialihkan ke `/login` | ✅ |
| TC-04 | Tambah produk | Isi form produk valid | Produk muncul di tabel, data tersimpan | ✅ |
| TC-05 | SKU duplikat | Tambah produk dengan SKU yang sudah ada | Pesan error, data tidak tersimpan | ✅ |
| TC-06 | Transaksi normal | Pilih produk, bayar cukup, proses | Nota dibuat, stok berkurang | ✅ |
| TC-07 | Stok tidak cukup | Minta qty melebihi stok | Transaksi ditolak, stok tidak berubah | ✅ |
| TC-08 | Uang kurang | Bayar < total | Tombol proses menolak / pesan error | ✅ |
| TC-09 | Cetak struk | Klik "Cetak struk" | Dialog print browser terbuka | ✅ |
| TC-10 | Export laporan | Klik "Export CSV" | File CSV terunduh, isi sesuai periode | ✅ |
| TC-11 | Hak akses kasir | Login kasir, buka `/reports` | Dialihkan ke `/dashboard` | ✅ |
| TC-12 | Menu admin | Login kasir | Menu Kategori & Laporan tidak tampil | ✅ |

> Pengujian dilakukan pada browser Chromium melalui dev server `npm run dev`.

---

## 6. Batasan & Pengembangan Lanjutan

Batasan versi saat ini:

- Pembayaran hanya tunai (belum ada QRIS / kartu / e-wallet).
- Satu outlet, belum multi-cabang.
- Belum ada barcode scanner dan manajemen supplier.
- Belum ada pencatatan stok masuk (pembelian) — stok diubah manual lewat form produk.

Ide pengembangan:

1. Modul pembelian & supplier + stok masuk otomatis.
2. Barcode scanner (input SKU) dan printer thermal.
3. Manajemen member/poin dan diskon per produk.
4. Multi-outlet dengan laporan per cabang.
5. Grafik tren penjualan bulanan dan analisis produk kurang laku.
