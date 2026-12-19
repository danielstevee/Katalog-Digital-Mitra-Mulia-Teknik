# MMT AI Service

FastAPI service untuk Web Chat, pencarian semantik katalog, dan sinkronisasi indeks OpenSearch. Layanan ini memakai intent classifier scikit-learn, Gemini untuk embedding dan jawaban produk, serta katalog produk dari aplikasi utama.

## Menjalankan lokal

Gunakan Python 3.13 dari direktori ini:

```bash
python3.13 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Isi kredensial yang diperlukan di .env
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Tanpa koneksi OpenSearch, pencarian memakai katalog lokal. Tanpa Gemini, jawaban dan pencarian tetap memiliki fallback lokal. `GET /health` melaporkan jumlah produk serta status konfigurasi layanan eksternal.

## Konfigurasi

| Variable | Fungsi |
|---|---|
| `OPENSEARCH_URL` | URL OpenSearch; gunakan `http://opensearch:9200` di Docker Compose atau URL Aiven. |
| `GEMINI_API_KEY` | Mengaktifkan embedding dan generasi jawaban katalog. |
| `CORS_ORIGINS` | Daftar origin Web, dipisahkan koma; default `localhost:3000` dan `localhost:5173`. |
| `WHATSAPP_ADMIN_NUMBER` | Nomor admin untuk tautan kontak WhatsApp; default `6282139419010`. |
| `FEEDBACK_ADMIN_SECRET` | Secret untuk mengamankan endpoint reindex; harus sama dengan secret di aplikasi utama. |
| `CATALOG_API_URL` | Base URL aplikasi utama. Service mengambil katalog dari `/api/v1/products`; jika kosong atau gagal, katalog lokal digunakan. |

Jangan commit `.env`. File `.env.example` hanya berisi nilai contoh.

## Endpoint

Semua respons versi API menggunakan envelope `{ "success": true, "message": "...", "data": ... }`; error memakai `{ "success": false, "message": "...", "errors": ... }`.

| Method | Endpoint | Kegunaan |
|---|---|---|
| GET | `/health` | Health probe dan jumlah produk yang dimuat. |
| GET | `/api/v1/health` | Health response dengan envelope standar. |
| POST | `/api/v1/ai/chat` | Web Chat: menerima `message` dan `history` (maksimum 10 turn). Maksimum 20 request per IP per menit. |
| POST | `/api/v1/ai/chat-image` | Analisis in-memory pelat identitas, sparepart, unit, atau kerusakan kompresor. Menerima `multipart/form-data` (`image`, `message` opsional, `history` JSON opsional); foto maksimal 3 MB dan 5 request per IP per menit. Foto tidak disimpan ke disk, database, atau object storage. |
| GET | `/api/v1/ai/search/semantic?q=oil%20filter&limit=5` | Hybrid search dan hasil produk dengan `db_id` untuk tautan detail web. |
| POST | `/api/v1/ai/reindex` | Mengambil katalog terbaru dan menjadwalkan embedding serta bulk upsert. Memerlukan header `X-Admin-Secret`. |

Request chat:

```json
{
  "message": "Harganya berapa?",
  "history": [{ "role": "user", "content": "Saya mencari oil filter Ingersoll Rand." }]
}
```

Hasil chat berisi `intent`, `reply`, `escalate_to_wa`, `show_wa_button`, `wa_cta_label`, `whatsapp_url`, dan `sources`. Setiap produk di `sources` menyertakan `db_id` serta `price` referensi (jika tersedia) yang disinkronkan dari `data/seed/products.json`, dan cocok dengan route `/products/$id`. Retrieval menyaring kandidat berambang skor, merek, dan kecocokan istilah; UI menerima maksimal tiga sumber. Jawaban Gemini memakai instruksi sistem profil resmi dan output sanitizer.

Endpoint `chat-image` menerima JPEG, PNG, dan WebP. Gemini memeriksa relevansi gambar lalu membaca merek, seri/model, kode part, dan jenis komponen. Foto hanya diteruskan dari memori request ke Gemini; tidak ada salinan yang disimpan ke filesystem, database, object storage, atau state global. Foto kerusakan berat diarahkan ke teknisi. Foto yang relevan mencari kandidat pada katalog, dan balasan selalu mengingatkan pengguna untuk melampirkan ulang foto saat membuka WhatsApp karena gambar dari Web Chat tidak ikut terkirim otomatis.

Reindex dipanggil aplikasi utama setelah perubahan produk. AI menerima `GET {CATALOG_API_URL}/api/v1/products` dengan timeout lima detik, memperbarui cache produk dan istilah guardrail, lalu mengembalikan status `queued`; embedding dan bulk upsert berjalan sebagai background task. Jika URL katalog kosong atau gagal, data lokal di `data/catalog/mmt_products_clean.json` menjadi fallback. Pada Docker, pemetaan nama ke ID seed tidak disertakan; ID diambil dari suffix `MMT-001`.

## Guardrail dan evaluasi

Intent classifier memetakan pesan dalam domain ke pertanyaan produk, layanan servis, prosedur pemesanan, atau keluhan teknis berat. Dataset seimbang berisi 136 sampel (34 per intent), termasuk rental industri dan pre-order unit custom. Model terpilih `LinearSVC`; evaluasi stratified holdout mencatat accuracy dan macro F1 masing-masing 0.8929. Istilah domain dibangun dari merek dan tipe komponen katalog ditambah kosakata servis, gejala, transaksi, dan sapaan. Input menjalani pemeriksaan prompt injection sebelum retrieval; enam turn terakhir diteruskan ke prompt Gemini.

Jalankan pemeriksaan offline:

```bash
python tests/test_guardrail.py
```

Hasil 45 skenario disimpan di `data/evaluation/guardrail_test_results.md`: 10 pertanyaan off-topic, 4 prompt injection, 2 sapaan, 10 pertanyaan in-domain, layanan website, merek di luar katalog, follow-up, sanitizer, CTA, sinkronisasi harga/ID, retrieval guardrail, rate limit chat, serta autentikasi reindex. Pencarian, Gemini, dan indexing dimock atau dilewati oleh skrip pengujian.

## Docker Compose

Dari root repo:

```bash
docker compose up --build ai
```

Service AI memakai `services/ai/.env` bila tersedia dan menunggu service OpenSearch. Untuk katalog aplikasi utama yang berjalan di luar Compose, isi `CATALOG_API_URL` dengan alamat yang dapat dijangkau dari container AI. `AI_OPENSEARCH_URL` di file `.env` root dapat diarahkan ke Aiven; nilai default Compose adalah `http://opensearch:9200`.

## Catatan integrasi

- `httpx` dipakai untuk mengambil katalog aplikasi utama saat reindex.
- Integrasi webhook Meta WhatsApp tidak digunakan; kanal pelanggan adalah Web Chat. Tautan WhatsApp hanya menjadi CTA ke admin/teknisi.
- Endpoint sentimen dan rekomendasi AI belum disediakan oleh service ini.
