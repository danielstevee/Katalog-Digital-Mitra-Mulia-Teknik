# Katalog Digital Mitra Mulia Teknik

pnpm dev

Platform katalog digital untuk **CV. Mitra Mulia Teknik** yang menyediakan informasi produk, layanan, serta sponsor dan merek sparepart dengan dukungan teknologi Artificial Intelligence (AI).

## Tentang Proyek

Katalog Digital Mitra Mulia Teknik merupakan proyek pengembangan aplikasi web yang bertujuan membantu pelanggan menemukan informasi produk dan sparepart teknik secara lebih mudah.

Platform ini dikembangkan dengan mengintegrasikan teknologi AI untuk meningkatkan pengalaman pencarian produk, memberikan rekomendasi, serta membantu tim memahami feedback pelanggan.

## Fitur Utama

- **Digital Product Catalog** — Menampilkan daftar produk beserta informasi dan spesifikasinya.
- **Semantic Search** — Pencarian produk menggunakan bahasa alami berdasarkan kemiripan makna.
- **Product Recommendations** — Memberikan rekomendasi produk yang relevan.
- **Customer Feedback** — Link feedback privat setelah transaksi selesai; berisi rating, nama, pesan, dan kategori (layanan/pembelian/penyewaan).
- **Sentiment Analysis** — Mengklasifikasikan feedback menjadi positif/negatif dengan LogisticRegression + TF-IDF.
- **AI Chatbot** — Membantu pelanggan memperoleh informasi terkait produk.
- **WhatsApp Contact** — Memudahkan pelanggan menghubungi perusahaan.

## Teknologi yang Digunakan

Teknologi yang direncanakan dalam pengembangan proyek:

| Bagian             | Teknologi                                |
| ------------------ | ---------------------------------------- |
| Fullstack (Public) | TanStack Start, Vite, Nitro              |
| UI & Styling       | Tailwind CSS, shadcn/ui                  |
| Database           | Supabase PostgreSQL                      |
| Penyimpanan File   | Supabase Storage                         |
| ORM                | Drizzle ORM                              |
| Search Engine      | OpenSearch                               |
| AI Service         | FastAPI (Python)                         |
| AI & Data Science  | Python, scikit-learn                     |
| Dashboard Admin    | React + Recharts (bawaan web), Streamlit |
| AI Integration     | Gemini API / OpenAI API                  |

## Struktur Branch

Pengembangan proyek menggunakan beberapa branch berdasarkan pembagian tanggung jawab tim.

| Branch         | Tanggung Jawab                                       |
| -------------- | ---------------------------------------------------- |
| `main`         | Branch utama proyek                                  |
| `frontend`     | Pengembangan katalog publik (TanStack Start)         |
| `ai`           | Pengembangan fitur Artificial Intelligence & FastAPI |
| `data-science` | Pengolahan data, dashboard, dan analisis             |

Tidak digunakan branch `backend` terpisah. Backend katalog berada di dalam TanStack Start, sedangkan layanan AI berada di FastAPI (`services/ai/`).

## Workflow Pengembangan

1. Setiap anggota mengembangkan fitur pada branch sesuai tanggung jawabnya.
2. Perubahan di-push ke branch masing-masing.
3. Anggota membuat Pull Request (PR) menuju `main`.
4. Perubahan harus melalui proses Code Review dan minimal satu approval.
5. Setelah persyaratan terpenuhi, perubahan dapat di-merge ke `main`.

Branch `main` dilindungi menggunakan GitHub Branch Protection Ruleset untuk menjaga kualitas dan stabilitas kode.

## Ruang Lingkup Proyek

Proyek ini berfokus pada pengembangan Minimum Viable Product (MVP) berupa katalog digital dengan fitur pencarian dan rekomendasi berbasis AI.

Fokus pengembangan adalah penyediaan informasi produk, kemudahan pencarian, dan peningkatan pengalaman pelanggan dalam memperoleh informasi.

## Tim Pengembang

**Capstone Asah 2026 — Team A26-CS121**

**Client:** CV. Mitra Mulia Teknik

---

_Developed as part of the Capstone Asah 2026 Program._

---

## Roadmap Implementasi (Checklist)

> Tandai `[x]` setelah pekerjaan selesai. Setiap step dikerjakan berurutan oleh tim terkait.

### Arsitektur Singkat

- **Public** — TanStack Start (katalog + API katalog, Drizzle → Supabase Postgres).
- **Admin (analitik, read-only)** — dashboard React bawaan web di route `/admin/dashboard`; sumber di `src/features/admin-dashboard/`, data JSON di `public/data/ds/`.
- **Admin (CRUD)** — Streamlit di `dashboard/` (dashboard milik Data Science, diakses lewat URL terpisah).
- **Data Science** — notebook model, artifact model, dan data dashboard JSON di `data-science/`; hasil model dibaca web lewat `public/data/ds/` tanpa server backend tambahan.
- **AI** — FastAPI di `services/ai/` (sentimen, rekomendasi, semantic search via OpenSearch, webhook WhatsApp).
- **Storage** — Foto produk disimpan di Supabase Storage; **semua data produk** (judul, deskripsi, harga, kategori, spesifikasi, status) disimpan di Supabase Postgres. `image_url` di tabel produk hanya berisi alamat file foto.
- **Konten Statis** — Halaman layanan dan sponsor/merek sparepart dikelola langsung di frontend (bukan dari dashboard).

### Step 0 — Fondasi & Bersih-bersih `[x]`

- [x] Hapus semua file contoh `demo-*` (`src/routes/demo/`, `src/components/demo-*`, `src/lib/demo-*`, `src/hooks/demo-*`, `src/data/demo-*`) dan `public/example-*`.
- [x] Reset `src/routes/index.tsx` menjadi halaman katalog.
- [x] Bersihkan `src/components/Header.tsx` (hapus menu Demos dan AIAssistant).
- [x] Buat struktur folder `services/ai/` (FastAPI) dan `dashboard/` (Streamlit); lihat README masing-masing.
- [x] Buat `docker-compose.yml` untuk PostgreSQL + OpenSearch (development).
- [x] Buat `.env.example` berisi `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_BASE_URL`, `GEMINI_API_KEY`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `OPENSEARCH_URL`, `FEEDBACK_ADMIN_SECRET`, ditambah `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` untuk development.
- [x] Update `API_CONTRACT.md` ke draft v1.1 (endpoint katalog + feedback + AI + WhatsApp, masih proposed).
- [x] Definisikan schema Drizzle: `products`, `product_events`, `feedback_invites`, `feedback`.
- [x] Pastikan feedback memakai invite token + rating 1–5, dan `order_ref` unik (1 order = 1 feedback).
- [x] Dokumentasikan kontrak schema bersama (Drizzle ↔ FastAPI ↔ Streamlit) di `docs/SCHEMA_CONTRACT.md`.
- [x] Jalankan `pnpm db:generate`.
- [x] Jalankan `pnpm db:migrate` setelah `DATABASE_URL` tersedia.

> Untuk migrasi lokal: salin `.env.example` ke `.env`, nyalakan Docker Desktop, jalankan `docker compose up -d db`, lalu `pnpm db:migrate`. Saat deploy, ganti `DATABASE_URL` dengan connection string Supabase.

### Step 1 — Katalog Publik (Fullstack) `[ ]`

- [ ] Seed data dummy produk dan `product_events`; konten layanan dan sponsor/merek disiapkan statis di frontend.
- [ ] Seed dummy `product_events` sebagai pemicu awal rekomendasi.
- [ ] Halaman Home, Daftar Produk (filter kategori), Detail Produk, Layanan (statis), Portofolio/Sponsor (statis), Feedback, Kontak.
- [ ] Pastikan katalog hanya menampilkan produk dengan `status = 'published'`.
- [ ] Catat event `click` saat kartu produk dibuka dan event `rent` / `buy` saat tombol Sewa / Beli ditekan (event `rent` / `buy` = niat/lead, bukan transaksi selesai).
- [ ] Tombol Pesan / Sewa / Beli mengarah ke WhatsApp dengan pesan berisi konteks produk.
- [x] Form feedback hanya melalui link token setelah transaksi selesai; kategori dan nama barang terisi otomatis dari order.
- [x] Verifikasi `pnpm build`, `pnpm lint`, dan `pnpm check` lolos.

### Step 2 — Dashboard Admin & CRUD Produk (Data Science) `[ ]`

**2a. Dashboard analitik React (read-only) — sudah digabung dari repo Data Science `[x]`

- [x] Route `/admin/dashboard` dengan tiga halaman: Ringkasan, Rekomendasi produk, Risiko batal (sumber: `src/features/admin-dashboard/`, kontrak data: `data-science/docs/API_CONTRACT_DS_usulan.md`).
- [x] Data JSON hasil model tersimpan di `public/data/ds/` dan dibaca langsung oleh dashboard (bisa diganti ke endpoint backend lewat `VITE_DATA_URL`).
- [x] Komponen `RelatedProducts` siap dipakai di halaman detail produk (Step 1 dan 5).
- [x] ID produk mengikuti nomor urut UMKM; lihat `docs/SCHEMA_CONTRACT.md` bagian "Kontrak ID Produk (Data Science)".
- [x] Tab **Kelola produk** di dashboard React: form tambah produk + tabel daftar produk + pratinjau kartu. **Front-end only** (mock `localStorage`, seed dari `public/data/ds/recommendations.json`); siap disambungkan ke `POST /api/v1/products` sesuai `API_CONTRACT.md` v1.2.
- [x] Halaman etalase publik `/products` (filter kategori + pencarian, hanya produk `published`).

**2b. Streamlit CRUD produk — menyusul `[ ]`

- [ ] Setup aplikasi Streamlit di `dashboard/` (`app.py` dan folder `pages/`).
- [ ] Tambahkan login admin sederhana (Streamlit secrets / basic auth).
- [ ] Halaman "Semua Produk": tabel judul, harga, kategori, status, tanggal.
- [ ] Form "Tambah Produk": judul, deskripsi, harga, kategori, spesifikasi, kompatibilitas, status, upload 1 foto.
- [ ] Upload foto ke Supabase Storage dan simpan `image_url` ke tabel `products`.
- [ ] Fitur edit produk (judul, deskripsi, harga, foto).
- [ ] Fitur hapus produk permanen (hard delete).
- [ ] Toggle status `draft` / `published`.
- [ ] Setiap tambah/edit/hapus produk memicu `POST /api/v1/ai/reindex`.
- [ ] Pastikan perubahan langsung tampil di katalog publik.

### Step 3 — Dataset & Model Sentimen `[ ]`

**Data Science**

- [ ] Notebook `01_data_collection.ipynb` — kumpulkan/membuat dataset dummy feedback dan interaksi produk.
- [ ] Notebook `02_preprocessing.ipynb` — cleaning teks dan pelabelan sentimen positif/negatif.
- [ ] Notebook `03_eda.ipynb` — eksplorasi distribusi sentimen dan pola interaksi produk.
- [ ] Simpan dataset dummy di `dashboard/seed/` dan seed ke tabel `product_events`.

**AI**

- [ ] Notebook `04_feature_engineering.ipynb` — Bag of Words dengan `CountVectorizer` dan TF-IDF dengan `TfidfVectorizer`.
- [ ] Notebook `05_modelling.ipynb` — latih `LogisticRegression`.
- [ ] Notebook `06_evaluation.ipynb` — akurasi, precision, recall, confusion matrix.
- [ ] Export model terlatih ke `services/ai/app/models/sentiment.joblib`.

### Step 4 — Sentimen Feedback & Statistik (AI + Data Science) `[ ]`

- [ ] Endpoint `POST /api/v1/ai/sentiment` memakai model `sentiment.joblib`.
- [ ] Dashboard menandai order selesai lalu memanggil `POST /api/v1/feedback/invites` untuk membuat link feedback privat (token berlaku 30 hari).
- [ ] TanStack memanggil endpoint saat feedback dikirim, lalu menyimpan `sentiment_label` dan `sentiment_score`.
- [ ] Siapkan alur retrain model saat feedback baru terkumpul (manual/terjadwal).
- [ ] Dashboard: distribusi sentimen positif/negatif dan tren sentimen.
- [ ] Dashboard: daftar feedback terbaru dengan filter khusus feedback negatif.
- [ ] Dashboard: tren interaksi `click` / `rent` / `buy` per hari/minggu.
- [ ] Dashboard: statistik produk & kategori, termasuk produk yang belum pernah berinteraksi.

### Step 5 — Rekomendasi Otomatis (AI) `[ ]`

- [ ] Endpoint `GET /api/v1/ai/recommendations/{product_id}`.
- [ ] Hitung rekomendasi dari event `click` (MVP: popularitas + co-click, produk saat ini dikecualikan).
- [ ] Tampilkan rekomendasi di halaman detail produk.
- [ ] Pastikan rekomendasi ikut berubah setelah ada klik baru.

### Step 6 — Semantic Search dengan OpenSearch (AI) `[ ]`

- [ ] Buat index OpenSearch dengan field `knn_vector`.
- [ ] Generate embedding multilingual (mis. `sentence-transformers`) di FastAPI.
- [ ] Endpoint `POST /api/v1/ai/reindex` untuk sinkron data produk ke index.
- [ ] Endpoint `GET /api/v1/ai/search/semantic?q=`.
- [ ] Search bar di katalog publik memanggil endpoint tersebut.

### Step 7 — Chatbot WhatsApp (AI) `[ ]`

- [ ] Siapkan nomor WhatsApp Business dan verifikasi Meta.
- [ ] Endpoint `GET /api/v1/whatsapp/webhook` untuk verifikasi.
- [ ] Endpoint `POST /api/v1/whatsapp/webhook` untuk menerima pesan.
- [ ] Balas pesan dengan Gemini/GPT API menggunakan konteks produk.
- [ ] Simpan riwayat percakapan (opsional).
- [ ] Uji webhook dengan URL publik (ngrok saat development).

### Step 8 — Finalisasi `[ ]`

- [ ] Proteksi dashboard dan endpoint AI (auth + CORS sesuai kebutuhan).
- [ ] Validasi request/response (Zod di TanStack, Pydantic di FastAPI).
- [ ] Deployment: TanStack Start, FastAPI, Streamlit, Supabase, OpenSearch.
- [ ] Update dokumentasi handoff antar tim (Fullstack, AI, Data Science).
