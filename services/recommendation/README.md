# Layanan Rekomendasi Produk (Data Science)

Layanan FastAPI yang menghitung "Produk Relevan" untuk halaman detail katalog CV. Mitra Mulia Teknik. Modelnya sama dengan `02_rekomendasi.ipynb` (hybrid: sering dipesan bersama + kemiripan produk, aturan merek, backoff kategori). Hasil top-5 identik dengan notebook (395/395).

**Produk baru langsung dapat rekomendasi, produk yang dihapus tidak meninggalkan slot kosong.** Setiap admin menambah, mengubah, atau menghapus produk, web memanggil layanan ini, lalu layanan menulis ulang tabel `product_recommendations`. Halaman produk tetap membaca tabel itu lewat endpoint web yang sudah ada, jadi frontend tidak perlu diubah.

## Cara kerja

```
Admin tambah / ubah / hapus produk (dashboard admin)
        │  POST /api/v1/products  ·  PATCH / DELETE /api/v1/products/:id   (TanStack)
        ▼
notifyCatalogChanged()  ──>  POST {DS_REC_BASE_URL}/api/v1/ds/recommendations/sync
                                        │
                     layanan ini membaca tabel products (DATABASE_URL yang sama)
                     menghitung ulang rekomendasi semua produk (< 1 detik untuk ±80 produk)
                     menulis ulang tabel product_recommendations (rank 1–10, produk saja)
                                        │
Halaman produk ──> GET /api/v1/products/:id/recommendations (TanStack, baca tabel) ──> tampil
```

| Bagian model                                                                                  | Kapan diperbarui                                                              |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Kemiripan produk (nama, kategori, merek, deskripsi)                                           | Setiap katalog berubah                                                        |
| Sering dicari bersama (tabel `recommendation_artifacts`; cadangan awal `artifacts/cooc.json`) | Tiap malam lewat GitHub Actions (`train.py`), dari pola awal + kunjungan asli |

Produk baru belum punya riwayat, sehingga skor "sering dicari bersama"-nya dipinjam dari produk sejenis. Merek dan kecocokan merek dibaca otomatis dari nama produk; admin cukup mengisi nama, kategori, dan deskripsi. Produk baru akan ikut muncul di rekomendasi produk lain setelah mulai punya riwayat (klik/pesanan).

## Endpoint

Dokumentasi interaktif: `/docs`.

| Method | Endpoint                                        | Fungsi                                                                                                          |
| ------ | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/v1/ds/recommendations/sync`               | Hitung ulang dan tulis tabel `product_recommendations`. Header `X-Admin-Secret` wajib bila `ADMIN_SECRET` diisi |
| GET    | `/api/v1/products/{id}/recommendations?limit=5` | Rekomendasi langsung dari layanan (produk + jasa), tanpa lewat tabel                                            |
| POST   | `/api/v1/recommendations/refresh`               | Muat ulang katalog tanpa menulis tabel                                                                          |
| GET    | `/api/v1/health`                                | Status layanan                                                                                                  |

Contoh respons sync:

```json
{
  "success": true,
  "message": "Recommendations synced successfully",
  "data": { "products": 80, "rows_written": 800, "items_without_history": 9 }
}
```

Respons GET mengikuti standar API contract tim (`success`, `message`, `data`), dengan `item_type` (`product`/`service`), `id`, `name`, `category`, `score`, `reason`, dan `new_product`.

## Pengaturan

| Variabel            | Fungsi                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------ |
| `CATALOG_SOURCE`    | `postgres` (tabel products web) atau `csv` (data/items.csv, untuk mencoba)                 |
| `DATABASE_URL`      | Connection string yang sama dengan web                                                     |
| `ADMIN_SECRET`      | Sama dengan `FEEDBACK_ADMIN_SECRET` di web                                                 |
| `SYNC_ON_STARTUP`   | `true`: tabel ditulis ulang setiap layanan menyala, untuk menyusul perubahan yang terlewat |
| `CACHE_TTL_SECONDS` | Interval cek katalog untuk GET langsung (default 60)                                       |
| `ALLOWED_ORIGINS`   | Domain yang boleh memanggil GET langsung (default `*`)                                     |

Di web, tambahkan `DS_REC_BASE_URL=https://<layanan-ini>` (lihat `.env.example` web).

## Menjalankan di laptop

```bash
cd services/recommendation
pip install -r requirements.txt

# coba tanpa database
CATALOG_SOURCE=csv uvicorn app:app --reload --port 8010

# dengan database lokal (docker compose up -d db) atau Supabase
CATALOG_SOURCE=postgres DATABASE_URL=postgresql://mmt:changeme@localhost:5432/mmt_catalog \
  uvicorn app:app --reload --port 8010
```

Sync manual tanpa menyalakan server: `python sync_recommendations.py` (butuh `DATABASE_URL`).

## Deploy ke Render

1. render.com → **New → Web Service** → pilih repo.
2. **Root Directory:** `services/recommendation`
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn app:app --host 0.0.0.0 --port $PORT`
5. **Environment:** `CATALOG_SOURCE=postgres`, `DATABASE_URL`, `ADMIN_SECRET`.
6. Setelah aktif, cek `https://<nama>.onrender.com/api/v1/health`, lalu isi `DS_REC_BASE_URL` di environment web.

Paket gratis Render "tidur" saat tidak dipakai, sehingga panggilan pertama bisa lebih dari 15 detik dan sync dari web bisa terlewat. Dua pengaman sudah disiapkan: sync otomatis saat layanan menyala (`SYNC_ON_STARTUP`) dan sync tiap malam lewat GitHub Actions.

## Dari mana "Sering dicari bersama"?

Di website, pelanggan tidak memesan banyak barang sekaligus; mereka melihat produk lalu diarahkan ke WhatsApp. Karena itu "keranjang" yang dipakai adalah **satu kunjungan (sesi)**: produk-produk yang dibuka atau diklik Beli/Sewa dalam kunjungan yang sama dianggap dicari bersama.

- Halaman detail produk mencatat otomatis ke tabel `product_events` (`click` saat halaman dibuka, `buy`/`rent` saat tombol diklik) dengan ID sesi acak. Tidak ada data pribadi.
- Sebagai bekal awal, dipakai **pola awal** dari pesanan simulasi bengkel (`data/prior_baskets.csv`, 1.485 pesanan). Kunjungan asli **ditambahkan** ke pola awal, sehingga rekomendasi tidak kosong saat data asli masih sedikit, dan pola asli makin dominan seiring bertambahnya kunjungan.
- Setelah kunjungan asli cukup banyak (misalnya ribuan sesi), pola awal bisa dimatikan dengan `USE_PRIOR=false`.

## Training dan sync berkala

`.github/workflows/sync-recommendations.yml` berjalan tiap pukul 00.00 WIB:

1. `train.py --source postgres` menghitung ulang skor dari pola awal + tabel `product_events`, lalu menyimpannya ke tabel `recommendation_artifacts` (baris `cooc`).
2. `sync_recommendations.py` menulis ulang tabel `product_recommendations`.
3. Layanan di Render membaca ulang tabel itu tiap `CACHE_TTL_SECONDS` (bawaan 60 detik), jadi skor baru langsung terpakai tanpa commit atau deploy ulang. Selama tabel masih kosong, layanan memakai file bawaan `artifacts/cooc.json`.

Butuh secret `DATABASE_URL` di **Settings → Secrets and variables → Actions** repo.
