# Kontrak Schema Bersama

Dokumen ini menjelaskan aturan penggunaan database oleh ketiga bagian proyek: TanStack Start (katalog publik), FastAPI (`services/ai/`), dan Streamlit (`dashboard/`).

## Sumber Kebenaran

`src/db/schema.ts` adalah satu-satunya sumber kebenaran schema. Migrasi hasil `pnpm db:generate` disimpan di `drizzle/`.

- FastAPI dan Streamlit **memakai tabel yang sama** melalui `DATABASE_URL`.
- FastAPI dan Streamlit **tidak boleh** membuat tabel atau migrasi sendiri.
- Perubahan struktur dilakukan di `src/db/schema.ts`, lalu `pnpm db:generate`, lalu commit file migrasi, lalu kabari tim.
- Nama field di TypeScript memakai `camelCase`; Drizzle memetakannya ke `snake_case` di SQL. Semua response API juga memakai `snake_case`.

## Tabel

### `products`

| Field            | Tipe             | Catatan                                                         |
| ---------------- | ---------------- | --------------------------------------------------------------- |
| `id`             | serial           | Primary key                                                     |
| `name`           | text             | Wajib                                                           |
| `description`    | text             | Wajib                                                           |
| `price`          | bigint           | Wajib, minimal 0                                                |
| `category`       | text             | Wajib, dipakai filter katalog                                   |
| `specifications` | jsonb            | Pasangan kunci–nilai string, default `{}`                       |
| `compatibility`  | jsonb            | Array string, default `[]`                                      |
| `image_url`      | text             | Alamat file foto, boleh kosong                                  |
| `status`         | `product_status` | `draft` atau `published`, default `draft`                       |
| `created_at`     | timestamptz      | Default waktu sekarang                                          |
| `updated_at`     | timestamptz      | Default waktu sekarang, diperbarui trigger `mmt_set_updated_at` |

Katalog publik hanya menampilkan `status = 'published'`.

### `product_events`

| Field        | Tipe                 | Catatan                                  |
| ------------ | -------------------- | ---------------------------------------- |
| `id`         | serial               | Primary key                              |
| `product_id` | integer              | FK ke `products.id`, `ON DELETE CASCADE` |
| `event_type` | `product_event_type` | `click`, `rent`, atau `buy`              |
| `session_id` | text                 | Opsional, pengelompokan sesi pengunjung  |
| `created_at` | timestamptz          | Default waktu sekarang                   |

`click` = kartu/detail produk dibuka. `rent` dan `buy` = niat/lead dari tombol Sewa/Beli, **bukan** transaksi selesai. Event dipakai untuk rekomendasi.

### `feedback_invites`

| Field           | Tipe                | Catatan                                    |
| --------------- | ------------------- | ------------------------------------------ |
| `id`            | serial              | Primary key                                |
| `token`         | text                | Unik, dipakai di URL `/feedback/{token}`   |
| `order_ref`     | text                | Unik, satu order = satu undangan           |
| `category`      | `feedback_category` | `service`, `purchase`, atau `rental`       |
| `item_name`     | text                | Nama barang/layanan, mengisi form otomatis |
| `customer_name` | text                | Nama pelanggan, mengisi form otomatis      |
| `expires_at`    | timestamptz         | Token berlaku 30 hari                      |
| `used_at`       | timestamptz         | Diisi saat feedback berhasil dikirim       |
| `created_at`    | timestamptz         | Default waktu sekarang                     |

### `feedback`

| Field             | Tipe                | Catatan                                                                                                         |
| ----------------- | ------------------- | --------------------------------------------------------------------------------------------------------------- |
| `id`              | serial              | Primary key                                                                                                     |
| `invite_id`       | integer             | Unik, FK ke `feedback_invites.id`, `ON DELETE SET NULL`                                                         |
| `order_ref`       | text                | Unik, satu order = satu feedback                                                                                |
| `category`        | `feedback_category` | Diambil dari undangan                                                                                           |
| `item_name`       | text                | Diambil dari undangan                                                                                           |
| `customer_name`   | text                | Diambil dari undangan                                                                                           |
| `rating`          | smallint            | Wajib, 1–5                                                                                                      |
| `message`         | text                | Wajib                                                                                                           |
| `sentiment_label` | `sentiment_label`   | `positive`, `negative`, atau `neutral`, diisi model sentimen in-process saat submit; `NULL` bila analisis gagal |
| `sentiment_score` | real                | Rentang 0–1, diisi model sentimen in-process; `NULL` bila analisis gagal                                        |
| `created_at`      | timestamptz         | Default waktu sekarang                                                                                          |

## Kontrak ID Produk (Data Science)

Hasil Data Science (`public/data/ds/recommendations.json`, `data-science/outputs/product_recommendations.csv`, dan dashboard `/admin/dashboard`) memakai **ID produk dari nomor urut list produk UMKM**:

- `products.id` saat seed mengikuti kolom `No.` pada list produk UMKM, yaitu **1–80** (No. 77 duplikat dari No. 76, dilewati). Daftar produk dan ID-nya tersedia di array `products` pada `public/data/ds/recommendations.json`.
- Jasa memakai **1–6** sesuai array `services` pada file yang sama.
- Dengan begitu rekomendasi, review, dan hasil analisis menunjuk ke produk yang sama dengan katalog.

Konsekuensi untuk implementasi:

- Saat seed produk (Step 1), isi `products.id` secara eksplisit dengan nomor UMKM tersebut, **atau** tambahkan kolom `source_no` (integer, unik) yang menyimpan nomor UMKM dan jadikan kolom itu rujukan rekomendasi.
- Format dan detail field ada di [`data-science/docs/API_CONTRACT_DS_usulan.md`](../data-science/docs/API_CONTRACT_DS_usulan.md).

## Enum

| Enum                 | Nilai                             |
| -------------------- | --------------------------------- |
| `product_status`     | `draft`, `published`              |
| `product_event_type` | `click`, `rent`, `buy`            |
| `feedback_category`  | `service`, `purchase`, `rental`   |
| `sentiment_label`    | `positive`, `negative`, `neutral` |

## Menjalankan Migrasi (Development)

1. Salin `.env.example` menjadi `.env`.
2. Isi `DATABASE_URL` dan variabel `POSTGRES_*` sesuai kebutuhan lokal; nilai contoh sudah saling cocok.
3. Pastikan Docker Desktop berjalan, lalu jalankan `docker compose up -d db`.
4. Jalankan `pnpm db:migrate`.
5. Verifikasi dengan `docker compose exec db psql -U mmt -d mmt_catalog -c '\dt'`.
6. (Opsional, sekali saja setelah integrasi sentimen) Isi label untuk feedback lama: `pnpm db:backfill-sentiment`.

Saat deploy, ganti `DATABASE_URL` dengan connection string Supabase. Schema dan migrasinya tetap sama.
