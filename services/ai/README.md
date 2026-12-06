# AI Service

Layanan FastAPI untuk Katalog Digital Mitra Mulia Teknik.

## Fungsi yang direncanakan

- Analisis sentimen feedback (`POST /api/v1/ai/sentiment`)
- Rekomendasi produk (`GET /api/v1/ai/recommendations/:product_id`)
- Semantic search dengan OpenSearch (`GET /api/v1/ai/search/semantic`)
- Sinkronisasi index (`POST /api/v1/ai/reindex`)
- Webhook WhatsApp (`GET` dan `POST /api/v1/whatsapp/webhook`)

## Status

Struktur folder disiapkan pada Step 0. Implementasi menyusul pada Step 3–7. Kode aplikasi ditempatkan di `app/`, model sentimen di `app/models/sentiment.joblib`.

## Kontrak

- Endpoint: `API_CONTRACT.md` di root repositori.
- Database: `docs/SCHEMA_CONTRACT.md`. Service ini memakai tabel yang sama dengan TanStack Start dan Streamlit melalui `DATABASE_URL`.
