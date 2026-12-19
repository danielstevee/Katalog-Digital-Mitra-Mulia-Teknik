# API Contract — Katalog Digital Mitra Mulia Teknik

Dokumen ini berisi kesepakatan komunikasi API antara Frontend, AI, dan Data Science dalam pengembangan Katalog Digital Mitra Mulia Teknik.

**Status:** Draft  
**Versi:** 1.3
**Catatan:** Endpoint mengikuti roadmap di `README.md` dan schema di `src/db/schema.ts`. Endpoint yang belum diimplementasi bersifat **proposed** dan masih dapat disesuaikan lewat kesepakatan tim.

---

## 1. API Overview

- Katalog publik dan endpoint feedback dijalankan di dalam TanStack Start.
- Layanan AI berjalan di FastAPI (`AI_BASE_URL`) dan diakses frontend melalui server proxy TanStack Start.
- Dashboard Streamlit memanggil endpoint yang sama untuk membuat link feedback dan melihat analitik.
- Endpoint Magic Link Review (bagian 5) berjalan di TanStack Start; endpoint admin dipanggil dashboard dan endpoint publik dipakai halaman review.
- Komunikasi menggunakan REST dengan format JSON dan penamaan field `snake_case`.

### 1.1 Base URL

```text
http://localhost:<PORT>/api/v1
```

`PORT` untuk TanStack Start dan FastAPI ditentukan bersama saat integrasi.

Khusus **Magic Link Review** (bagian 5), path lengkap ditulis persis
`/api/admin/review-links` dan `/api/public/review-links/{token}` sehingga
keduanya **tidak** digabung dengan prefix `/api/v1` di atas.

### 1.2 Format Data

- Format request dan response menggunakan JSON.
- Penamaan field menggunakan `snake_case`.
- Menggunakan HTTP method sesuai kebutuhan.
- Setiap response menggunakan format yang konsisten.

### 1.3 Perubahan v1.2

- Menambah endpoint manajemen produk (admin): `POST /products` dan `GET /admin/products`, ditambah unggah foto `POST /uploads/product-image` (proposed); lihat bagian 3.3–3.5.
- Frontend dashboard admin (`/admin/dashboard`, tab "Kelola produk") dan halaman etalase `/products` saat ini berjalan dengan mock `localStorage`. Kontrak di bagian 3.3–3.5 adalah acuan backend, bukan implementasi yang sudah hidup.

### 1.4 Perubahan v1.3

- Menambah empat endpoint Magic Link Review: `POST /api/admin/review-links`, `GET /api/admin/review-links`, `GET /api/public/review-links/{token}`, dan `POST /api/public/review-links/{token}/submit`; lihat bagian 5.
- Frontend dashboard admin (`/admin/dashboard`, tab "Kelola produk") menambah tombol/modal **Generate Magic Link** dan kartu riwayat status `Active` / `Used` / `Expired` dengan mock `localStorage` di `src/features/review-links/`.
- Halaman publik `/review/{token}` belum dibuat; endpoint publik pada bagian 5.3–5.4 masih bersifat **proposed** untuk backend nanti.

---

## 2. Standar Response

### 2.1 Success Response

```json
{
  "success": true,
  "message": "Data retrieved successfully",
  "data": {}
}
```

### 2.2 Error Response

```json
{
  "success": false,
  "message": "An error occurred",
  "errors": null
}
```

---

## 3. Katalog & Manajemen Produk

### 3.0 Katalog Publik (tanpa autentikasi)

Hanya produk dengan `status = 'published'` yang boleh ditampilkan. Klien tidak dapat mengirim parameter `status`.

| Method | Endpoint        | Fungsi                  |
| ------ | --------------- | ----------------------- |
| GET    | `/products`     | Mengambil daftar produk |
| GET    | `/products/:id` | Mengambil detail produk |

### 3.1 GET `/products`

Query opsional: `category`.

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "Kompresor Angin",
      "description": "Kompresor untuk kebutuhan industri",
      "price": 2500000,
      "category": "Kompresor",
      "specifications": { "daya": "5 HP" },
      "compatibility": ["Filter Udara"],
      "image_url": "https://example.com/image.jpg",
      "status": "published",
      "created_at": "2026-12-06T00:00:00Z",
      "updated_at": "2026-12-06T00:00:00Z"
    }
  ]
}
```

### 3.2 GET `/products/:id`

Response `data` berupa satu objek produk dengan field sama seperti daftar. Mengembalikan `404` jika produk tidak ditemukan atau masih `draft`.

### 3.3 POST `/products` (admin)

Menambah produk baru ke katalog. Dipanggil form **Kelola produk** pada dashboard admin (`/admin/dashboard`). Header wajib: `X-Admin-Secret: <FEEDBACK_ADMIN_SECRET>`.

> Status saat ini: **proposed**. Frontend masih memakai mock `localStorage`; begitu endpoint ini hidup, ganti mock pada `src/features/products/lib/store.ts` dengan `fetch` ke endpoint ini.

**Request body**

```json
{
  "name": "Kompresor Angin 5 HP",
  "description": "Kompresor untuk kebutuhan industri kecil.",
  "price": 2500000,
  "category": "Penjualan Unit",
  "specifications": { "Merek": "AIRMAN", "Daya": "5 HP" },
  "compatibility": ["Filter Udara", "Oli 10W-30"],
  "image_url": "https://cdn.example.com/products/kompresor-5hp.jpg",
  "status": "published"
}
```

**Aturan field**

| Field            | Wajib | Aturan                                                         |
| ---------------- | ----- | -------------------------------------------------------------- |
| `name`           | ya    | Teks, 1–120 karakter                                           |
| `description`    | ya    | Teks, maksimal 3000 karakter                                   |
| `price`          | ya    | Bilangan bulat rupiah, minimal `0` (tanpa desimal)             |
| `category`       | ya    | Teks non-kosong; dipakai filter katalog                        |
| `specifications` | tidak | Objek `string → string`, default `{}`                          |
| `compatibility`  | tidak | Array string, default `[]`                                     |
| `image_url`      | tidak | URL hasil unggah (bagian 3.5) atau URL absolut, default `null` |
| `status`         | tidak | `draft` atau `published`, default `draft`                      |

**Response `201`**

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": 81,
    "name": "Kompresor Angin 5 HP",
    "description": "Kompresor untuk kebutuhan industri kecil.",
    "price": 2500000,
    "category": "Penjualan Unit",
    "specifications": { "Merek": "AIRMAN", "Daya": "5 HP" },
    "compatibility": ["Filter Udara", "Oli 10W-30"],
    "image_url": "https://cdn.example.com/products/kompresor-5hp.jpg",
    "status": "published",
    "created_at": "2026-12-12T08:00:00Z",
    "updated_at": "2026-12-12T08:00:00Z"
  }
}
```

Catatan backend:

- `id` diisi otomatis dari sequence `products.id`. Seed awal memakai nomor urut UMKM **1–80** (lihat `docs/SCHEMA_CONTRACT.md`), jadi produk baru diharapkan mulai dari **81** dan tidak boleh menimpa nomor tersebut.
- Setelah produk dibuat, diubah, atau dihapus, backend **wajib** memanggil `POST /ai/reindex` (bagian 6.3) agar pencarian dan rekomendasi ikut diperbarui.
- Produk `draft` tidak boleh muncul di `GET /products` maupun `GET /products/:id`.

**Error**

| Status | Kondisi                                           |
| ------ | ------------------------------------------------- |
| `400`  | Body bukan JSON atau tipe field tidak sesuai      |
| `401`  | Header `X-Admin-Secret` salah atau tidak ada      |
| `422`  | Validasi gagal (nama kosong, harga negatif, dll.) |

### 3.4 GET `/admin/products` (admin)

Daftar **semua** produk (termasuk `draft`) untuk tabel "Daftar produk" di dashboard admin. Header sama dengan bagian 3.3. Query opsional: `status` (`draft` | `published`).

Response `data` berupa array objek produk dengan field sama seperti bagian 3.1, diurutkan produk terbaru lebih dulu.

### 3.5 POST `/uploads/product-image` (admin, proposed)

Unggah foto produk ke Supabase Storage.

| Properti             | Nilai                                     |
| -------------------- | ----------------------------------------- |
| Header               | `X-Admin-Secret: <FEEDBACK_ADMIN_SECRET>` |
| Content-Type         | `multipart/form-data`                     |
| Field                | `file`                                    |
| Format yang diterima | `image/jpeg`, `image/png`, `image/webp`   |
| Ukuran maksimal      | 5 MB                                      |

**Response `201`**

```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "image_url": "https://<project>.supabase.co/storage/v1/object/public/products/kompresor-5hp.jpg"
  }
}
```

Hasil `image_url` dikirim kembali ke `POST /products` (bagian 3.3). Frontend demo saat ini mengubah foto menjadi `data:image/...` di browser agar muat di `localStorage`; pada produksi nilai seperti itu **tidak** boleh disimpan ke database — foto wajib lewat endpoint ini.

---

## 4. Feedback Privat

Feedback hanya dapat dikirim melalui link undangan yang dibuat setelah transaksi selesai. Satu `order_ref` hanya boleh memiliki satu feedback.

| Method | Endpoint            | Fungsi                            |
| ------ | ------------------- | --------------------------------- |
| POST   | `/feedback/invites` | Membuat undangan feedback (admin) |
| GET    | `/feedback/:token`  | Mengambil data prefill form       |
| POST   | `/feedback`         | Mengirim feedback dan rating      |

### 4.1 POST `/feedback/invites`

Header: `X-Admin-Secret: <FEEDBACK_ADMIN_SECRET>`. Token berlaku 30 hari sejak dibuat.

```json
{
  "order_ref": "INV/2026/001",
  "category": "service",
  "item_name": "Maintenance Kompresor",
  "customer_name": "PT Contoh"
}
```

```json
{
  "success": true,
  "message": "Feedback invite created successfully",
  "data": {
    "token": "random-token",
    "expires_at": "2027-01-05T00:00:00Z"
  }
}
```

Frontend membuka form di `/feedback/{token}`.

### 4.2 GET `/feedback/:token`

Mengembalikan `category`, `item_name`, `customer_name`, `order_ref`, dan `expires_at` untuk mengisi form otomatis. Mengembalikan `404` jika token tidak ditemukan dan `410` jika sudah kedaluwarsa atau terpakai.

### 4.3 POST `/feedback`

```json
{
  "token": "random-token",
  "rating": 5,
  "message": "Pelayanan sangat baik dan responsif."
}
```

Server mengambil `category`, `item_name`, `customer_name`, dan `order_ref` dari undangan, menjalankan model sentimen **in-process** (lihat [6.1](#61-post-aisentiment)), lalu menyimpan `sentiment_label` dan `sentiment_score`. Jika analisis gagal, kedua field bernilai `null` dan pengiriman ulasan tetap berhasil. Rating harus 1–5.

```json
{
  "success": true,
  "message": "Feedback submitted successfully",
  "data": {
    "id": 1,
    "order_ref": "INV/2026/001",
    "rating": 5,
    "sentiment_label": "positive",
    "sentiment_score": 0.98,
    "created_at": "2026-12-06T00:00:00Z"
  }
}
```

Mengembalikan `409` jika `order_ref` sudah memiliki feedback.

### 4.4 Endpoint yang dihapus

`POST /products/:id/reviews` tidak dipakai lagi. Ulasan dibuat hanya lewat undangan feedback di atas.

---

## 5. Magic Link Review

Endpoint untuk membuat dan memakai **link ulasan sekali pakai**. Token bersifat rahasia, tidak dapat ditebak, dan hanya boleh berhasil dipakai satu kali.

**Status implementasi:** dashboard admin sudah memakai mock `localStorage` untuk dua endpoint admin (5.1–5.2). Halaman publik `/review/{token}` belum dibuat, sehingga endpoint 5.3–5.4 masih **proposed** dan menjadi acuan backend.

### 5.0 Ringkasan endpoint dan aturan

| Method | Endpoint                                  | Autentikasi      | Fungsi                                         |
| ------ | ----------------------------------------- | ---------------- | ---------------------------------------------- |
| POST   | `/api/admin/review-links`                 | `X-Admin-Secret` | Membuat token dan magic URL                    |
| GET    | `/api/admin/review-links`                 | `X-Admin-Secret` | Riwayat link beserta status                    |
| GET    | `/api/public/review-links/{token}`        | tanpa auth       | Memvalidasi token dan mengambil data produk    |
| POST   | `/api/public/review-links/{token}/submit` | tanpa auth       | Mengirim rating/ulasan dan menghanguskan token |

**Aturan status**

| Status    | Kondisi                                                           |
| --------- | ----------------------------------------------------------------- |
| `active`  | Token belum dipakai dan `expires_at` masih setelah waktu sekarang |
| `used`    | `used_at` terisi; status ini didahulukan meski belum kedaluwarsa  |
| `expired` | Token belum dipakai tetapi `expires_at` sudah lewat               |

**Aturan umum**

- `magic_url` selalu berformat `https://<host>/review/{token}`.
- Token dibuat acak, bersifat URL-safe, dan tidak boleh berurutan.
- `expires_in_days` berlaku 1–90 hari, default **7 hari** jika tidak dikirim.
- `customer_name` bersifat opsional saat generate, maksimal 80 karakter.
- Semua timestamp memakai format ISO 8601 UTC, mis. `2026-12-22T09:00:00.000Z`.
- Endpoint admin wajib memakai header `X-Admin-Secret: <FEEDBACK_ADMIN_SECRET>`.

### 5.1 POST `/api/admin/review-links`

Membuat link ulasan baru untuk satu produk.

**Request body**

```json
{
  "product_id": 1,
  "customer_name": "Ibu Sari",
  "expires_in_days": 7
}
```

| Field             | Wajib | Aturan                                        |
| ----------------- | ----- | --------------------------------------------- |
| `product_id`      | ya    | Bilangan bulat, harus ada di tabel `products` |
| `customer_name`   | tidak | Teks maksimal 80 karakter, `null` jika kosong |
| `expires_in_days` | tidak | Bilangan bulat 1–90, default `7`              |

**Response `201`**

```json
{
  "success": true,
  "message": "Review link created successfully",
  "data": {
    "id": 4,
    "token": "a91f3c82d7e04b6f915c2d8a07be3f11",
    "magic_url": "https://katalog.example.com/review/a91f3c82d7e04b6f915c2d8a07be3f11",
    "product_id": 1,
    "product_name": "AUTO DRAIN VALVE FILTER SELENOID LISTRIK",
    "customer_name": "Ibu Sari",
    "status": "active",
    "expires_at": "2026-12-22T09:00:00.000Z",
    "used_at": null,
    "created_at": "2026-12-15T09:00:00.000Z"
  }
}
```

**Error**

| Status | Kondisi                                                             |
| ------ | ------------------------------------------------------------------- |
| `400`  | Body bukan JSON atau tipe field tidak sesuai                        |
| `401`  | Header `X-Admin-Secret` salah atau tidak ada                        |
| `404`  | `product_id` tidak ditemukan                                        |
| `422`  | `expires_in_days` di luar 1–90 atau `customer_name` terlalu panjang |
| `500`  | Token gagal dibuat atau gagal disimpan                              |

### 5.2 GET `/api/admin/review-links`

Mengambil riwayat link untuk tabel **Magic Link Review** di dashboard. Query opsional: `status` (`active` | `used` | `expired`) dan `product_id`. Hasil diurutkan link terbaru lebih dulu.

**Response `200`**

```json
{
  "success": true,
  "message": "Review links retrieved successfully",
  "data": [
    {
      "id": 4,
      "token": "a91f3c82d7e04b6f915c2d8a07be3f11",
      "magic_url": "https://katalog.example.com/review/a91f3c82d7e04b6f915c2d8a07be3f11",
      "product_id": 1,
      "product_name": "AUTO DRAIN VALVE FILTER SELENOID LISTRIK",
      "customer_name": "Ibu Sari",
      "status": "active",
      "expires_at": "2026-12-22T09:00:00.000Z",
      "used_at": null,
      "created_at": "2026-12-15T09:00:00.000Z"
    },
    {
      "id": 3,
      "token": "91b5f0c3e2aa4d17b8e60c91f4a2d550",
      "magic_url": "https://katalog.example.com/review/91b5f0c3e2aa4d17b8e60c91f4a2d550",
      "product_id": 3,
      "product_name": "AUTO DRAIN VALVE FILTER TANGKI",
      "customer_name": null,
      "status": "expired",
      "expires_at": "2026-12-08T09:00:00.000Z",
      "used_at": null,
      "created_at": "2026-12-01T09:00:00.000Z"
    }
  ]
}
```

**Error**

| Status | Kondisi                                      |
| ------ | -------------------------------------------- |
| `400`  | Query `status` atau `product_id` tidak valid |
| `401`  | Header `X-Admin-Secret` salah/tidak ada      |

### 5.3 GET `/api/public/review-links/{token}`

Memvalidasi token saat halaman review dibuka. Endpoint ini tidak memerlukan autentikasi karena kepemilikan token menjadi izin aksesnya.

**Response `200` — token aktif**

```json
{
  "success": true,
  "message": "Review link validated successfully",
  "data": {
    "status": "active",
    "expires_at": "2026-12-22T09:00:00.000Z",
    "customer_name": "Ibu Sari",
    "product": {
      "id": 1,
      "name": "AUTO DRAIN VALVE FILTER SELENOID LISTRIK",
      "description": "Katup pembuangan kondensat otomatis untuk sistem kompresor udara.",
      "category": "Pengadaan Spareparts",
      "price": 1030000,
      "image_url": null
    }
  }
}
```

`customer_name` dipakai sebagai prefill form customer. Bila `null`, field nama customer dikosongkan dan wajib diisi customer.

**Error — token tidak ditemukan (`404`)**

```json
{
  "success": false,
  "message": "Review link not found",
  "errors": {
    "code": "REVIEW_LINK_NOT_FOUND"
  }
}
```

Token salah format, tidak ada, atau sudah dihapus menghasilkan `404` yang sama.

**Error — token kedaluwarsa (`410`)**

```json
{
  "success": false,
  "message": "Review link expired",
  "errors": {
    "code": "REVIEW_LINK_EXPIRED"
  }
}
```

**Error — token sudah terpakai (`410`)**

```json
{
  "success": false,
  "message": "Review link already used",
  "errors": {
    "code": "REVIEW_LINK_USED"
  }
}
```

### 5.4 POST `/api/public/review-links/{token}/submit`

Mengirim rating dan ulasan. Server **wajib** memvalidasi ulang token, menyimpan review, lalu menetapkan `used_at` secara atomik sehingga token tidak dapat dipakai kedua kali.

**Request body**

```json
{
  "customer_name": "Ibu Sari",
  "rating": 5,
  "comment": "Pelayanan cepat dan produk berfungsi dengan baik."
}
```

| Field           | Wajib | Aturan                                                                                                          |
| --------------- | ----- | --------------------------------------------------------------------------------------------------------------- |
| `customer_name` | tidak | Teks maksimal 80 karakter; bila kosong, server memakai `customer_name` dari token; bila keduanya kosong → `422` |
| `rating`        | ya    | Bilangan bulat, minimal 1, maksimal 5                                                                           |
| `comment`       | ya    | Teks setelah trim, minimal 3, maksimal 1000 karakter                                                            |

**Response `201`**

```json
{
  "success": true,
  "message": "Review submitted successfully",
  "data": {
    "id": 12,
    "product_id": 1,
    "customer_name": "Ibu Sari",
    "rating": 5,
    "comment": "Pelayanan cepat dan produk berfungsi dengan baik.",
    "created_at": "2026-12-15T10:15:00.000Z",
    "link": {
      "status": "used",
      "used_at": "2026-12-15T10:15:00.000Z"
    }
  }
}
```

Setelah `201`, permintaan GET maupun submit berikutnya untuk token yang sama menghasilkan `410` dengan `REVIEW_LINK_USED`.

**Error**

| Status | Kondisi                                                                                |
| ------ | -------------------------------------------------------------------------------------- |
| `400`  | Body bukan JSON atau tipe field tidak sesuai                                           |
| `404`  | Token tidak ditemukan (`REVIEW_LINK_NOT_FOUND`)                                        |
| `410`  | Token kedaluwarsa (`REVIEW_LINK_EXPIRED`) atau sudah terpakai (`REVIEW_LINK_USED`)     |
| `422`  | Rating di luar 1–5, komentar kosong/terlalu panjang, atau nama customer tidak tersedia |
| `500`  | Review gagal disimpan                                                                  |

Untuk submit bersamaan pada token yang sama, hanya satu request yang mendapat `201`; request lainnya mendapat `410` `REVIEW_LINK_USED`.

---

## 6. AI Service

Analisis sentimen tetap dijalankan **in-process di server Node** (`src/server/sentiment`) memakai model dari `data-science/04_sentimen_review.ipynb` yang diekspor ke `src/server/sentiment/model.json`. Web Chat, pencarian katalog, analisis foto, dan sinkronisasi indeks dijalankan di FastAPI. Request sentimen divalidasi dengan Zod; request FastAPI divalidasi dengan Pydantic.

| Method | Endpoint | Layanan | Fungsi | Status |
| ------ | -------- | ------- | ------ | ------ |
| POST | `/ai/sentiment` | TanStack / Node | Menganalisis sentimen teks | Diimplementasi |
| GET | `/ai/recommendations/:product_id` | TanStack | Rekomendasi produk berbasis event | Proposed |
| POST | `/api/v1/ai/chat` | FastAPI | Web Chat dengan guardrail, intent, pencarian katalog, dan RAG | Diimplementasi |
| POST | `/api/v1/ai/chat-image` | FastAPI | Analisis foto nameplate/sparepart sementara | Diimplementasi |
| POST | `/api/v1/ai/reindex` | FastAPI | Sinkronisasi katalog dan pembaruan indeks OpenSearch | Diimplementasi |
| GET | `/api/v1/ai/search/semantic` | FastAPI | Pencarian produk bahasa alami | Diimplementasi |

### 6.1 POST `/ai/sentiment`

Request: `{ "message": "Pelayanan sangat baik" }`. `message` wajib 1–2000 karakter dan body harus strict. Rate limit 60 permintaan/menit per IP; `422` untuk payload tidak valid dan `400` bila body bukan JSON.

Response `data`: `{ "label": "positive", "score": 0.98 }`. `label` bernilai `positive`, `negative`, atau `neutral`; `score` adalah probabilitas kelas terpilih dan dipakai sebagai `sentiment_score` pada tabel `feedback`. Model, preprocessing, dan ambang batas mengikuti jalur penyimpanan feedback di bagian 4.3; verifikasi Python ↔ TypeScript ada di `data-science/verify_sentimen_parity.py`.

### 6.2 GET `/ai/recommendations/:product_id`

Endpoint proposed: rekomendasi berdasarkan event `click` (popularitas dan co-click), dengan produk saat ini dikecualikan. Response `data` berupa array produk sesuai format katalog.

### 6.3 POST `/api/v1/ai/chat`

FastAPI menerima pesan terbaru dan maksimal 10 turn percakapan sebelumnya. TanStack Start meneruskan request browser ke layanan AI melalui server proxy.

```json
{
  "message": "Harganya berapa?",
  "history": [
    { "role": "user", "content": "Saya mencari oil filter Atlas Copco." },
    { "role": "assistant", "content": "Saya menemukan referensi oil filter." }
  ]
}
```

`message` wajib 1–1000 karakter. `history` opsional; setiap `content` wajib 1–1500 karakter dan `role` bernilai `user` atau `assistant`. Response `data` berisi `intent`, `reply`, `escalate_to_wa`, `show_wa_button`, `wa_cta_label`, `whatsapp_url`, dan `sources`. Source produk menyertakan `db_id` serta `price` referensi katalog jika tersedia. FastAPI membatasi chat hingga 20 request per IP per menit.

### 6.4 POST `/api/v1/ai/chat-image`

Menerima `multipart/form-data` dengan field `image` wajib, `message` opsional (maksimal 500 karakter), serta `history` opsional berupa JSON maksimal enam turn teks. Tipe gambar JPEG, PNG, atau WebP, maksimal 3 MB. Foto diproses sementara di memori request dan tidak disimpan ke disk, database, atau object storage. FastAPI membatasi endpoint ini hingga 5 request per IP per menit. Response `data` menyertakan `extracted_info`, `sources`, `show_wa_button`, `wa_cta_label`, `escalate_to_wa`, dan `whatsapp_url`. Pengguna perlu melampirkan ulang foto saat WhatsApp terbuka.

### 6.5 POST `/api/v1/ai/reindex`

Dipanggil setelah katalog berubah. Request memakai header `X-Admin-Secret`, yang harus cocok dengan `FEEDBACK_ADMIN_SECRET`. FastAPI mengambil `GET {CATALOG_API_URL}/api/v1/products` dengan timeout 5 detik, memperbarui cache produk, lalu menjadwalkan embedding dan bulk upsert OpenSearch di background.

Response `data`: `{ "indexed_count": 79, "status": "queued" }`. Jika `CATALOG_API_URL` kosong atau tidak dapat diakses, FastAPI menggunakan katalog lokal.

### 6.6 GET `/api/v1/ai/search/semantic`

Query `q` wajib dan `limit` opsional (default 5). Response `data.results` menyertakan `db_id`, nama produk, merek, jenis part, skor kemiripan, harga jika tersedia, dan status konfirmasi.

---

## 7. Web Chat TanStack Proxy

Browser hanya memanggil route TanStack Start berikut. Proxy meneruskan request ke FastAPI menggunakan `AI_BASE_URL` dari environment server.

| Method | Endpoint browser | Fungsi |
| ------ | ---------------- | ------ |
| POST | `/api/v1/ai/chat` | Validasi payload, rate limit per IP 20 request/menit, proxy ke FastAPI dengan timeout 20 detik. |
| POST | `/api/v1/ai/chat-image` | Proxy multipart foto; validasi JPG/PNG/WebP maksimal 3 MB, rate limit 6 request/menit, timeout 30 detik. |
| GET | `/api/v1/ai/search/semantic?q=...&limit=...` | Proxy pencarian semantik dengan timeout 8 detik. |

Jika FastAPI tidak dapat dijangkau atau timeout, proxy mengembalikan HTTP 503 dengan envelope error. Chat Widget mengirim maksimal enam pesan sebelumnya sebagai history, menampilkan sumber produk dan tautan detail, serta menyediakan CTA WhatsApp. Foto chat hanya dipratinjau memakai Object URL; riwayat hanya berisi teks/ringkasan. Foto tidak disimpan ke browser storage, database, atau object storage dan harus dilampirkan ulang saat WhatsApp terbuka.

---

## 8. Perubahan dari Draft v1.0

| Endpoint lama                                    | Keputusan                                      |
| ------------------------------------------------ | ---------------------------------------------- |
| `GET /services`                                  | Dihapus; konten layanan statis di frontend     |
| `GET /portfolio`, `GET /portfolio/:id`           | Dihapus; konten portofolio statis di frontend  |
| `GET` / `POST /products/:id/reviews`             | Diganti alur undangan feedback di bagian 4     |
| `POST /search/semantic`                          | Diganti `GET /ai/search/semantic`              |
| `GET /products/:id/recommendations`              | Diganti `GET /ai/recommendations/:product_id`  |
| `GET /products/:id/sentiment`, `/review-summary` | Dihapus; analitik tampil di dashboard          |
| `POST /chat`                                     | Diganti Web Chat `/api/v1/ai/chat` di bagian 7 |

---

## 9. HTTP Status Codes

| Status Code | Keterangan                                      |
| ----------- | ----------------------------------------------- |
| 200         | Request berhasil                                |
| 201         | Data berhasil dibuat                            |
| 400         | Request tidak valid                             |
| 401         | Autentikasi admin gagal (header salah)          |
| 404         | Data tidak ditemukan                            |
| 409         | Konflik, misalnya order sudah memiliki feedback |
| 410         | Token kedaluwarsa atau sudah terpakai           |
| 413         | File unggahan terlalu besar                     |
| 422         | Validasi data gagal                             |
| 500         | Kesalahan pada server                           |

---

## 10. Ketentuan Integrasi

1. Frontend memanggil endpoint katalog dan feedback yang disediakan TanStack Start.
2. Browser memanggil proxy AI TanStack; hanya server TanStack yang meneruskan request ke `AI_BASE_URL`. WhatsApp hanya dipakai sebagai tautan kontak pada respons chat.
3. Dashboard dan layanan AI memakai database yang sama seperti yang didefinisikan di `docs/SCHEMA_CONTRACT.md`.
4. API key dan kredensial disimpan di environment server, bukan di frontend.
5. Semua perubahan endpoint atau struktur response harus dikomunikasikan kepada anggota terkait.
6. Endpoint yang belum tersedia dapat menggunakan mock data selama pengembangan frontend. Untuk produk, mock ada di `src/features/products/lib/store.ts` (`localStorage`) dan harus diganti dengan `POST /products` (bagian 3.3) begitu endpoint siap.
7. Endpoint manajemen produk (bagian 3.3–3.5) wajib memeriksa `X-Admin-Secret`. Foto produk disimpan di Supabase Storage dan hanya `image_url` yang masuk ke tabel `products`.
8. Setiap tambah, ubah, atau hapus produk memicu `POST /ai/reindex` (bagian 6.3) supaya katalog, pencarian, dan rekomendasi tetap sinkron.
9. Endpoint Magic Link Review (bagian 5) mengikuti aturan `X-Admin-Secret`, status single-use, dan penggunaan `errors.code` pada 404/410.
10. Mock Magic Link Review ada di `src/features/review-links/` (`localStorage`) dan baru memakai dua endpoint admin (5.1–5.2). Endpoint publik (5.3–5.4) menunggu halaman `/review/{token}` dan backend.

---

## 11. Catatan Pengembangan

Dokumen ini adalah draft yang diselaraskan dengan schema dan roadmap saat ini. Endpoint yang masih proposed akan ditandai `[x]` di README setelah diimplementasi dan diuji bersama.
