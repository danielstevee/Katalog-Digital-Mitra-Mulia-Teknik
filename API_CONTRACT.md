# API Contract — Katalog Digital Mitra Mulia Teknik

Dokumen ini berisi kesepakatan komunikasi API antara Frontend, Backend, AI, dan Data Science dalam pengembangan Katalog Digital Mitra Mulia Teknik.

**Status:** Draft  
**Versi:** 1.0

---

## 1. API Overview

API digunakan untuk menghubungkan frontend dengan backend serta layanan AI dan Data Science.

Komunikasi menggunakan REST API dengan format data JSON.

### 1.1 Base URL

```text
http://localhost:<PORT>/api/v1
```

Port backend akan ditentukan dan disepakati oleh tim.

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

## 3. Product API

Digunakan untuk mengambil informasi produk dan sparepart.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/products` | Mengambil daftar produk |
| GET | `/products/:id` | Mengambil detail produk |

### Contoh Response

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "Kompresor Angin",
      "category": "Kompresor",
      "description": "Kompresor untuk kebutuhan industri",
      "price": 2500000,
      "image_url": "https://example.com/image.jpg",
      "specifications": {},
      "compatibility": []
    }
  ]
}
```

---


## 4. Services & Portfolio API

Digunakan untuk menampilkan informasi layanan dan portofolio perusahaan.

### 4.1 Services API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/services` | Mengambil daftar layanan |

**GET `/services`**

Contoh response:
```json
{
  "success": true,
  "message": "Services retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "Maintenance Mesin Industri",
      "description": "Layanan perawatan dan perbaikan mesin industri.",
      "image_url": "https://example.com/maintenance.jpg"
    },
    {
      "id": 2,
      "name": "Instalasi Panel Listrik",
      "description": "Layanan instalasi dan pemasangan panel listrik.",
      "image_url": "https://example.com/panel.jpg"
    }
  ]
}
```

### 4.2 Portfolio API

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/portfolio` | Mengambil daftar portofolio |
| GET | `/portfolio/:id` | Mengambil detail portofolio |

**GET `/portfolio`**

Contoh response:
```json
{
  "success": true,
  "message": "Portfolio retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "Instalasi Mesin Produksi",
      "description": "Proyek instalasi mesin produksi pada fasilitas industri.",
      "image_url": "https://example.com/project-1.jpg"
    },
    {
      "id": 2,
      "title": "Pemasangan Panel Listrik",
      "description": "Proyek pemasangan panel listrik untuk kebutuhan industri.",
      "image_url": "https://example.com/project-2.jpg"
    }
  ]
}
```

**GET `/portfolio/:id`**

Contoh response:
```json
{
  "success": true,
  "message": "Portfolio detail retrieved successfully",
  "data": {
    "id": 1,
    "title": "Instalasi Mesin Produksi",
    "client_name": "PT Maju Jaya Industri",
    "location": "Surabaya, Jawa Timur",
    "project_date": "2026-08-15",
    "description": "Proyek instalasi mesin produksi untuk mendukung proses operasional industri.",
    "work_details": [
      "Instalasi mesin produksi",
      "Pengaturan dan konfigurasi mesin",
      "Pengujian fungsi dan performa mesin"
    ],
    "images": [
      {
        "id": 1,
        "image_url": "https://example.com/project-1.jpg",
        "caption": "Proses instalasi mesin produksi"
      },
      {
        "id": 2,
        "image_url": "https://example.com/project-2.jpg",
        "caption": "Proses pengujian mesin"
      },
      {
        "id": 3,
        "image_url": "https://example.com/project-3.jpg",
        "caption": "Hasil akhir instalasi"
      }
    ]
  }
}
```

---


## 5. Review & Rating API

Digunakan untuk mengelola dan menampilkan ulasan serta penilaian pelanggan.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/products/:id/reviews` | Mengambil ulasan produk |
| POST | `/products/:id/reviews` | Mengirim ulasan dan rating |

### Contoh Request

```json
{
  "customer_name": "Pelanggan",
  "rating": 5,
  "comment": "Produk berkualitas dan sesuai kebutuhan"
}
```

### Contoh Response

```json
{
  "success": true,
  "message": "Review submitted successfully",
  "data": {
    "customer_name": "Pelanggan",
    "rating": 5,
    "comment": "Pelayanan sangat baik, responsif, dan memuaskan."
  }
}
```

---

## 6. Semantic Search API

Digunakan untuk mencari produk berdasarkan kata kunci atau deskripsi kebutuhan pelanggan menggunakan bahasa alami.

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/search/semantic` | Melakukan pencarian semantik |

### Contoh Request

```json
{
  "query": "Saya mencari kompresor untuk kebutuhan bengkel",
  "limit": 10
}
```

### Contoh Response

```json
{
  "success": true,
  "message": "Search completed successfully",
  "data": {
    "results": [
      {
        "product_id": 1,
        "name": "Kompresor Angin",
        "similarity_score": 0.95
      }
    ]
  }
}
```

---

## 7. Product Recommendation API

Digunakan untuk menampilkan rekomendasi produk berdasarkan kemiripan informasi, kategori, spesifikasi, dan rating.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/products/:id/recommendations` | Mengambil rekomendasi produk |

---

## 8. Sentiment Analysis & Review Summary API

Digunakan untuk menganalisis sentimen dan menghasilkan ringkasan ulasan pelanggan.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/products/:id/sentiment` | Mengambil hasil analisis sentimen |
| GET | `/products/:id/review-summary` | Mengambil ringkasan ulasan |

### Contoh Response

```json
{
  "success": true,
  "message": "Sentiment analysis retrieved successfully",
  "data": {
    "total_reviews": 20,
    "positive": 15,
    "negative": 5,
    "summary": "Sebagian besar pelanggan memberikan ulasan positif."
  }
}
```

---

## 9. AI Chatbot API

Digunakan untuk menjawab pertanyaan dasar pelanggan mengenai produk berdasarkan informasi katalog yang tersedia.

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/chat` | Mengirim pertanyaan ke chatbot |

### Contoh Request

```json
{
  "message": "Apa fungsi kompresor angin?",
  "session_id": "session-001"
}
```

### Contoh Response

```json
{
  "success": true,
  "message": "Chat response generated successfully",
  "data": {
    "reply": "Kompresor angin digunakan untuk menghasilkan udara bertekanan.",
    "session_id": "session-001"
  }
}
```

---

## 10. HTTP Status Codes

| Status Code | Keterangan |
|---|---|
| 200 | Request berhasil |
| 201 | Data berhasil dibuat |
| 400 | Request tidak valid |
| 404 | Data tidak ditemukan |
| 422 | Validasi data gagal |
| 500 | Kesalahan pada server |

---

## 11. Ketentuan Integrasi

1. Frontend menggunakan endpoint yang disediakan oleh Backend.
2. Backend bertanggung jawab mengelola request, response, validasi, dan akses database.
3. Backend menjadi penghubung antara frontend dengan layanan AI dan Data Science.
4. AI dan Data Science bertanggung jawab menyediakan hasil pemrosesan sesuai format yang disepakati.
5. API key dan kredensial layanan disimpan di environment backend, bukan di frontend.
6. Setiap perubahan endpoint atau struktur response harus dikomunikasikan kepada anggota terkait.
7. Endpoint yang belum tersedia dapat menggunakan mock data selama proses pengembangan frontend.

---

## 12. Catatan Pengembangan

Dokumen ini merupakan rancangan awal API Contract. Endpoint, struktur data, parameter, dan format response akan disesuaikan berdasarkan hasil diskusi serta kesepakatan seluruh anggota tim.

Setiap endpoint harus memiliki definisi request dan response yang jelas sebelum diintegrasikan ke aplikasi.