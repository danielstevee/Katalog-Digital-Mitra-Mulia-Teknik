# Integrasi Rekomendasi Realtime ke Repo Web

Paket ini membuat bagian **"Produk Relevan"** di halaman produk selalu mengikuti katalog dan perilaku pengunjung:

1. **Produk baru langsung punya rekomendasi**, produk yang dihapus tidak meninggalkan slot kosong. Setiap admin menambah, mengubah, atau menghapus produk, web meminta layanan rekomendasi menulis ulang tabel `product_recommendations`.
2. **Rekomendasi belajar dari pengunjung asli.** Halaman produk mencatat produk yang dibuka dan tombol Beli/Sewa yang diklik per kunjungan (tabel `product_events`, tanpa data pribadi). Tiap malam pola "sering dicari bersama" dihitung ulang dari catatan itu dan disimpan di database (tabel `recommendation_artifacts`), jadi tidak ada commit otomatis ke repo.

Tampilan halaman produk tidak berubah, kecuali label "Sering dipesan" menjadi **"Sering dicari"** (lebih sesuai, karena di website pelanggan melihat dan bertanya, bukan memesan).

## Isi paket (path sama dengan repo web)

| File                                                          | Status      | Keterangan                                                                                                                                                                                  |
| ------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `services/recommendation/`                                    | Baru        | Layanan FastAPI rekomendasi (README di dalamnya)                                                                                                                                            |
| `.github/workflows/sync-recommendations.yml`                  | Baru        | Training + sync tiap malam (hasil ke database, tanpa commit)                                                                                                                                |
| `drizzle/0006_rekomendasi_realtime.sql`, `drizzle/meta/*`     | Baru/diubah | Migrasi (setelah 0005 PIN admin): mengaktifkan kembali tabel `product_events` dan menambah tabel `recommendation_artifacts` (hasil training, JSONB). Keduanya RLS aktif seperti tabel admin |
| `src/db/schema.ts`                                            | Diubah      | Tabel `product_events` diaktifkan (sebelumnya dikomentari), tambah tabel `recommendation_artifacts`                                                                                         |
| `src/routes/api/v1/products.$id.events.ts`                    | Baru        | `POST /api/v1/products/:id/events` untuk mencatat kunjungan (rate limit 60/menit per IP, method lain 405, pola sama dengan route lain)                                                      |
| `src/features/products/lib/events.ts`                         | Baru        | Pencatat kunjungan di browser (ID sesi acak, gagal diam-diam)                                                                                                                               |
| `src/features/product-detail/ProductDetailPage.tsx`           | Diubah      | Catat `click` saat halaman dibuka, `buy`/`rent` saat tombol diklik                                                                                                                          |
| `src/server/product-api.ts`                                   | Diubah      | Tambah `notifyRecommendationSync()` dan `notifyCatalogChanged()`                                                                                                                            |
| `src/routes/api/v1/products.ts`, `products.$id.ts`            | Diubah      | POST/PATCH/DELETE memanggil `notifyCatalogChanged()`                                                                                                                                        |
| `src/features/admin-dashboard/components/RelatedProducts.tsx` | Diubah      | Label "Sering dicari"                                                                                                                                                                       |
| `src/routeTree.gen.ts`                                        | Diubah      | Hasil generate TanStack Router untuk route baru                                                                                                                                             |
| `.env.example`                                                | Diubah      | Tambah `DS_REC_BASE_URL`                                                                                                                                                                    |

`notifyAiReindex()` milik tim AI tetap dipanggil seperti sebelumnya.

## Langkah

1. **Masukkan ke repo** (branch baru, lalu Pull Request): salin isi paket ke root repo web dan timpa file yang ada.
2. **Jalankan migrasi** ke database: `pnpm db:migrate` (membuat tabel `product_events` dan `recommendation_artifacts`).
3. **Deploy layanan** `services/recommendation` ke Render (langkah di README layanan). Environment: `CATALOG_SOURCE=postgres`, `DATABASE_URL` (sama dengan web), `ADMIN_SECRET` (sama dengan `FEEDBACK_ADMIN_SECRET` web).
4. **Environment web**: tambah `DS_REC_BASE_URL=https://<layanan-rekomendasi>.onrender.com`.
5. **GitHub Actions**: Settings → Secrets and variables → Actions → tambah secret `DATABASE_URL`.
6. **Cek**: buka `https://<layanan-rekomendasi>.onrender.com/api/v1/health`, tambah produk dari dashboard admin, lalu buka halaman produknya.

## Yang sudah diuji

Database Postgres dari semua migrasi `drizzle/` (0000–0006, termasuk 0005 PIN admin dari main), web dijalankan dengan `vite dev`, layanan rekomendasi dijalankan bersamaan:

- Tambah produk lewat `POST /api/v1/products` (dengan `image_url`, sesuai validasi terbaru) → halaman produk baru langsung punya 10 rekomendasi
- Hapus produk → rekomendasi produk lain tetap 10 item (rank 1–10), produk yang dihapus hilang
- Membuka halaman produk dan klik "Beli Produk" di browser → tercatat di `product_events` dengan sesi yang sama; event tidak valid ditolak (422), produk tidak ada (404)
- Simulasi 150 kunjungan yang membuka Oli Kaeser lalu Auto Drain → setelah training malam, Auto Drain naik ke rekomendasi #1 di halaman Oli Kaeser; 79 produk lain tetap punya 10 rekomendasi
- 79 produk awal tanpa data kunjungan: top-5 sama dengan `data-science/outputs/product_recommendations.csv` (395/395)
- Training dengan `--source postgres` menyimpan hasil ke `recommendation_artifacts`; layanan yang sedang jalan memakai skor baru dalam 60 detik tanpa restart; selama tabel kosong layanan memakai file bawaan `artifacts/cooc.json`
- Sync tanpa `X-Admin-Secret` yang benar ditolak (401)
- `tsc --noEmit` tidak menambah error baru

## Tabel `recommendation_artifacts`

Satu baris per hasil training (`name = 'cooc'`, `payload` JSONB sekitar 30 KB, `updated_at`). Tabel ini hanya ditulis oleh `train.py` dan dibaca oleh layanan rekomendasi; web tidak perlu membacanya. File `services/recommendation/artifacts/cooc.json` di repo tetap ada sebagai skor awal dan tidak pernah diubah otomatis.

## Catatan di luar paket ini

`tsc` melaporkan 3 error yang sudah ada sebelumnya: `src/db/seed.ts` mengimpor `db` yang tidak diekspor dari `src/db/index.ts` (kemungkinan membuat `pnpm db:seed` gagal) dan `src/features/products/lib/validate.ts` (`input.price` bisa `null`).
