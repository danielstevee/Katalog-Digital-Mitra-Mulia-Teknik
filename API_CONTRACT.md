# API Contract — Katalog Digital Mitra Mulia Teknik

Dokumen ini berisi kesepakatan komunikasi API antara Frontend, AI, dan Data Science dalam pengembangan Katalog Digital Mitra Mulia Teknik.

**Status:** Draft integrasi v1.2
**Versi:** 1.2
**Catatan:** Katalog, feedback, sentimen, rekomendasi, dan database mengikuti roadmap di `README.md` serta schema di `src/db/schema.ts`. Semantic search, chat RAG, dan webhook memiliki implementasi awal pada `services/ai/`; endpoint lainnya tetap **proposed** sampai diuji bersama integrasi frontend/database.

---

## 1. API Overview

- Katalog publik dan endpoint feedback dijalankan di dalam TanStack Start.
- Endpoint AI dan webhook WhatsApp dijalankan di layanan FastAPI (`AI_BASE_URL`).
- Dashboard Streamlit memanggil endpoint yang sama untuk membuat link feedback dan melihat analitik.
- Komunikasi menggunakan REST dengan format JSON dan penamaan field `snake_case`.

### 1.1 Base URL

```text
http://localhost:<PORT>/api/v1
```

`PORT` untuk TanStack Start dan FastAPI ditentukan bersama saat integrasi.

### 1.2 Format Data

- Format request dan response menggunakan JSON.
- Penamaan field menggunakan `snake_case`.
- Menggunakan HTTP method sesuai kebutuhan.
- Setiap response menggunakan format yang konsisten.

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

## 3. Katalog Publik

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

Server mengambil `category`, `item_name`, `customer_name`, dan `order_ref` dari undangan, memanggil `POST /ai/sentiment`, lalu menyimpan `sentiment_label` dan `sentiment_score`. Rating harus 1–5.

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

## 5. AI Service

Dijalankan di FastAPI. Validasi request mengikuti Pydantic.

| Method | Endpoint                          | Fungsi                            |
| ------ | --------------------------------- | --------------------------------- |
| POST   | `/ai/sentiment`                   | Menganalisis sentimen teks        |
| GET    | `/ai/recommendations/:product_id` | Rekomendasi produk                |
| POST   | `/ai/reindex`                     | Sinkron data produk ke OpenSearch |
| GET    | `/ai/search/semantic`             | Pencarian produk bahasa alami     |
| POST   | `/ai/chat`                         | Chat RAG untuk web frontend       |

### 5.1 POST `/ai/sentiment`

Request: `{ "message": "Pelayanan sangat baik" }`
Response `data`: `{ "label": "positive", "score": 0.98 }`.

### 5.2 GET `/ai/recommendations/:product_id`

Berdasarkan event `click` (popularitas dan co-click). Produk saat ini dikecualikan. Response `data`: array produk sesuai format katalog.

### 5.3 POST `/ai/reindex`

Response `data`: `{ "indexed_count": 42 }`. Dipanggil dashboard setelah produk ditambah, diubah, atau dihapus.

### 5.4 GET `/ai/search/semantic`

Query: `q` (wajib), `limit` (opsional, default 10). Response `data`:

```json
{
  "results": [
    {
      "product_id": 1,
      "name": "Kompresor Angin",
      "similarity_score": 0.95
    }
  ]
}
```

Endpoint tersedia pada `GET /api/v1/ai/search/semantic?q=...&limit=...`. Response mengikuti envelope standar (`success`, `message`, `data`). Implementasi saat ini memakai Gemini embeddings + OpenSearch hybrid search dan fallback katalog lokal. Sinkronisasi otomatis dari tabel database melalui `/ai/reindex` masih belum tersedia.

### 5.5 POST `/ai/chat`

Endpoint tersedia pada `POST /api/v1/ai/chat` dengan request `{ "message": "Ada oil filter Atlas Copco?" }`. `data` berisi intent, jawaban, flag eskalasi WhatsApp, URL admin, dan sumber katalog. Guardrail menolak pertanyaan di luar domain sebelum panggilan LLM. Keluhan teknis berat langsung dieskalasikan.

---

## 6. Webhook WhatsApp

Dijalankan di FastAPI.

| Method | Endpoint            | Fungsi                      |
| ------ | ------------------- | --------------------------- |
| GET    | `/whatsapp/webhook` | Verifikasi webhook Meta     |
| POST   | `/whatsapp/webhook` | Menerima dan membalas pesan |

Endpoint tersedia pada `/api/v1/whatsapp/webhook`. Verifikasi memakai `hub.verify_token` (`WA_VERIFY_TOKEN`) dan mengembalikan `hub.challenge`. Balasan memakai konteks produk dari katalog melalui Gemini. Atur `WA_APP_SECRET` untuk memvalidasi header `X-Hub-Signature-256`; outbound reply membutuhkan `WA_ACCESS_TOKEN` dan `WA_PHONE_NUMBER_ID`.

---

## 7. Perubahan dari Draft v1.0

| Endpoint lama                                    | Keputusan                                     |
| ------------------------------------------------ | --------------------------------------------- |
| `GET /services`                                  | Dihapus; konten layanan statis di frontend    |
| `GET /portfolio`, `GET /portfolio/:id`           | Dihapus; konten portofolio statis di frontend |
| `GET` / `POST /products/:id/reviews`             | Diganti alur undangan feedback di bagian 4    |
| `POST /search/semantic`                          | Diganti `GET /ai/search/semantic`             |
| `GET /products/:id/recommendations`              | Diganti `GET /ai/recommendations/:product_id` |
| `GET /products/:id/sentiment`, `/review-summary` | Dihapus; analitik tampil di dashboard         |
| `POST /chat`                                     | Diganti webhook WhatsApp di bagian 6          |

---

## 8. HTTP Status Codes

| Status Code | Keterangan                                      |
| ----------- | ----------------------------------------------- |
| 200         | Request berhasil                                |
| 201         | Data berhasil dibuat                            |
| 400         | Request tidak valid                             |
| 404         | Data tidak ditemukan                            |
| 409         | Konflik, misalnya order sudah memiliki feedback |
| 410         | Token kedaluwarsa atau sudah terpakai           |
| 422         | Validasi data gagal                             |
| 500         | Kesalahan pada server                           |

---

## 9. Ketentuan Integrasi

1. Frontend memanggil endpoint katalog dan feedback yang disediakan TanStack Start.
2. Endpoint AI dan WhatsApp dipanggil melalui `AI_BASE_URL`.
3. Dashboard dan layanan AI memakai database yang sama seperti yang didefinisikan di `docs/SCHEMA_CONTRACT.md`.
4. API key dan kredensial disimpan di environment server, bukan di frontend.
5. Semua perubahan endpoint atau struktur response harus dikomunikasikan kepada anggota terkait.
6. Endpoint yang belum tersedia dapat menggunakan mock data selama pengembangan frontend.

---

## 10. Catatan Pengembangan

Dokumen ini adalah draft yang diselaraskan dengan schema dan roadmap saat ini. Endpoint yang masih proposed akan ditandai `[x]` di README setelah diimplementasi dan diuji bersama.
