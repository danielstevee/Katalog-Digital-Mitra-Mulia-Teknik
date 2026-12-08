# AI Service — Katalog Digital MMT

FastAPI service untuk semantic product search dan customer support berbasis intent + retrieval-augmented generation (RAG). Service ini memakai katalog MMT 79 produk, classifier scikit-learn lokal, OpenSearch, dan Gemini. Service tidak membuat atau mengubah schema database; kontrak tabel bersama tetap berada di [`../../docs/SCHEMA_CONTRACT.md`](../../docs/SCHEMA_CONTRACT.md).

## Struktur

```text
services/ai/
├── app/main.py                 # API, routing, guardrail, RAG, webhook
├── data/catalog/               # raw dan katalog produk yang telah dibersihkan
├── data/evaluation/            # hasil pengujian guardrail
├── data/training/              # intent dataset dan evaluasi model
├── models/intent_classifier.joblib
├── scripts/                    # preprocessing, training, index setup
├── tests/test_guardrail.py      # 10 off-topic + 8 in-domain checks
├── Dockerfile
├── .env.example
└── requirements.txt
```

Data dan artefak ML lokal ini bukan secret. File `.env` berisi kredensial tidak boleh di-commit atau dimasukkan ke image.

## Quick start lokal

Gunakan Python 3.13. Dari root repositori:

```bash
cd services/ai
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
# Isi GEMINI_API_KEY dan OPENSEARCH_URL bila ingin mengaktifkan layanan eksternal.
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Tanpa kredensial layanan eksternal, health, guardrail, dan pencarian fallback lokal tetap dapat digunakan. Gemini diperlukan untuk jawaban RAG, sedangkan OpenSearch diperlukan untuk hybrid search penuh.

## Environment

| Variable | Wajib | Keterangan |
|---|---|---|
| `OPENSEARCH_URL` | Saat memakai OpenSearch | URL Aiven HTTPS atau OpenSearch lokal HTTP |
| `AI_OPENSEARCH_URL` | Compose | URL OpenSearch yang dapat dijangkau container; default `http://opensearch:9200` |
| `GEMINI_API_KEY` | Untuk embedding dan RAG | API key server-side; jangan pernah kirim ke browser |
| `CORS_ORIGINS` | Tidak | Daftar origin frontend dipisahkan koma; default `http://localhost:3000` |
| `WHATSAPP_ADMIN_NUMBER` | Tidak | Nomor E.164 digit-only untuk link eskalasi |
| `WA_VERIFY_TOKEN` | Untuk verifikasi Meta | Token verifikasi webhook |
| `WA_ACCESS_TOKEN` | Untuk balasan outbound | Meta Cloud API access token |
| `WA_PHONE_NUMBER_ID` | Untuk balasan outbound | Phone Number ID dari Meta |
| `WA_APP_SECRET` | Produksi webhook | Memvalidasi `X-Hub-Signature-256` dengan HMAC-SHA256 |

Salin `.env.example` ke `.env`, lalu ganti placeholder sebelum deployment. Set `WA_APP_SECRET` pada deployment publik agar request POST webhook yang tidak ditandatangani ditolak.

## API

Semua endpoint menggunakan prefix versi `/api/v1`; endpoint singkat lama tersedia untuk kompatibilitas sementara.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/health` | Health probe untuk container |
| GET | `/api/v1/health` | Health response dengan envelope standar |
| GET | `/api/v1/ai/search/semantic?q=oil%20filter&limit=5` | Hybrid search dan kartu produk relevan |
| POST | `/api/v1/ai/chat` | Chat RAG dengan guardrail, classifier, atau eskalasi teknisi |
| GET | `/api/v1/whatsapp/webhook` | Meta webhook challenge verification |
| POST | `/api/v1/whatsapp/webhook` | Pesan masuk; balasan dikirim bila token dan phone ID tersedia |

Success response versi API memakai format `{ "success": true, "message": "...", "data": ... }`. Kesalahan HTTP dan validasi memakai `{ "success": false, "message": "...", "errors": ... }`. `POST /api/v1/ai/chat` menerima `{"message":"Ada oil filter Atlas Copco?"}`. Endpoint legacy `/api/search`, `/api/chat`, dan `/webhook/whatsapp` masih tersedia selama migrasi klien.

## Pemrosesan chat

1. Guardrail cek topik katalog, sparepart, servis, dan pemesanan. Topik di luar cakupan dijawab lokal tanpa retrieval atau panggilan LLM.
2. TF-IDF classifier memilih `tanya_produk_sparepart`, `layanan_servis`, `prosedur_pemesanan`, atau `keluhan_teknis_berat`.
3. Keluhan teknis berat langsung diarahkan ke teknisi dan tidak didiagnosis oleh model.
4. Intent lain memakai embedding `gemini-embedding-001` 768 dimensi dan OpenSearch `multi_match` + k-NN pada `mmt_products`.
5. Gemini `gemini-2.5-flash` menyusun jawaban dari hasil katalog. Instruksi sistem melarang mengarang harga/stok; item `needs_confirmation` memicu permintaan foto pelat identitas atau part code.
6. Bila OpenSearch atau Gemini tidak tersedia, katalog lokal dipakai untuk pencarian dan jawaban grounded fallback.

## Dataset dan evaluasi

`data/training/intent_dataset.csv` memuat 120 utterance seimbang (30 per intent), termasuk merek dan nama produk katalog. Training melakukan normalisasi Bahasa Indonesia/WhatsApp, stratified 80:20 split, dan 5-fold CV untuk Logistic Regression serta LinearSVC. Artefak pemenang ada di `models/intent_classifier.joblib`; metrik tersimpan pada `data/training/intent_eval_report.json`.

Hasil evaluasi saat ini: Logistic Regression — CV Macro F1 0.7714 ± 0.0615, test accuracy 0.9167, test Macro F1 0.9188; LinearSVC — CV Macro F1 0.7726 ± 0.0677, test accuracy 0.9167, test Macro F1 0.9188. Data test hanya 24 contoh, sehingga hasil ini belum menggantikan evaluasi dengan percakapan pelanggan nyata.

## Menjalankan training dan guardrail

```bash
python scripts/train_intent_classifier.py
python tests/test_guardrail.py
```

Training menulis ulang dataset, evaluasi, dan classifier. Guardrail memeriksa 10 pertanyaan off-topic dan 8 pertanyaan domain tanpa layanan eksternal; tabel hasilnya ditulis ke `data/evaluation/guardrail_test_results.md`. Untuk menyiapkan indeks OpenSearch, jalankan `python scripts/setup_opensearch.py`; script tersebut menghapus dan membuat ulang index, jadi jalankan hanya pada environment yang memang boleh di-reindex.

## Container

```bash
docker build -t mmt-ai:local services/ai
docker run --rm -p 8000:8000 --env-file services/ai/.env mmt-ai:local
```

Image berjalan sebagai user non-root, hanya memuat katalog dan model runtime, serta menyediakan Docker health check pada `/health`. Jalankan satu worker per container agar model tidak diduplikasi di memori; skala horizontal melalui jumlah container.

Untuk menjalankannya bersama OpenSearch development di Compose, salin `.env.example` root menjadi `.env`, lalu jalankan `docker compose --profile ai up --build ai`. Compose memakai `AI_OPENSEARCH_URL=http://opensearch:9200` di jaringan container; untuk Aiven, ubah variable tersebut menjadi URL HTTPS Aiven.

## Status batas integrasi

Semantic search, classifier intent, RAG chat, guardrail, dan WhatsApp webhook tersedia. Endpoint sentimen, rekomendasi produk, dan reindex dari tabel Supabase belum diimplementasikan; endpoint tersebut tetap berstatus roadmap pada kontrak proyek. Index OpenSearch saat ini dibangun dari katalog file yang disediakan.
