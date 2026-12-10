# Dashboard Admin React — CV. Mitra Mulia Teknik

Dashboard admin (read-only) untuk katalog digital: ringkasan permintaan pelanggan, rekomendasi produk katalog, dan simulasi risiko pesanan batal. React + Tailwind CSS + Recharts.

> **Status: sudah terintegrasi ke repo web.** Sumber di `src/features/admin-dashboard/`, route `/admin/dashboard`, data di `public/data/ds/`. Dokumen ini dipertahankan sebagai penjelasan isi dashboard dan alur datanya. Demo lama (aplikasi Vite terpisah): https://capstone-asah-ds.vercel.app

> Data pesanan adalah **data sintetis** untuk demonstrasi. Dashboard ini bukan CMS: tidak ada fitur tambah atau ubah produk.

## Isi

| Menu | Isi | Sumber data |
|---|---|---|
| Ringkasan | KPI, tren order per bulan, item terlaris, tingkat batal per lama respon. Filter periode dan kategori | `public/data/ds/dashboard.json` |
| Rekomendasi Produk | Cari produk, lihat produk dan jasa terkait beserta alasannya | `public/data/ds/recommendations.json` (dari `02_rekomendasi.ipynb`) |
| Risiko Batal | Simulasi peluang batal menurut jenis pesanan, waktu masuk, dan lama respon; contoh daftar prioritas balasan | `public/data/ds/cancel_risk.json` (dari `03_prediksi_batal.ipynb`) |

## Alur data

```
data-science/outputs/ (hasil notebook 02 dan 03) ─> public/data/ds/*.json ─> React
```

Semua perhitungan dilakukan di Python saat notebook dijalankan. React hanya membaca file JSON, jadi dashboard tidak membutuhkan server backend dan tidak ada bagian full-stack yang perlu diubah.

```bash
# jalankan web (dashboard di http://localhost:3000/admin/dashboard)
pnpm dev
```

File JSON di `public/data/ds/` sudah final dan disertakan. JSON hanya perlu diperbarui bila data atau model berubah; untuk itu jalankan ulang notebook 02 dan 03 dengan dataset lengkap dari repositori arsip Data Science, lalu perbarui file JSON tersebut.

## Struktur kode

```
src/features/admin-dashboard/
├── components/
│   ├── RelatedProducts.tsx   rekomendasi untuk halaman detail produk katalog
│   ├── RiskGauge.tsx         pengukur jarum peluang batal
│   ├── Logo.tsx              ikon pressure gauge
│   └── ui.tsx                kartu, KPI, loading, pesan error, select, badge
├── pages/
│   ├── OverviewPage.tsx      menu Ringkasan
│   ├── RecommendationPage.tsx
│   └── CancelRiskPage.tsx
└── lib/
    ├── types.ts              bentuk JSON (kontrak data)
    ├── data.ts               alamat data (VITE_DATA_URL)
    ├── useJson.ts            memuat JSON dengan status loading / error
    └── format.ts             format angka, persen, rupiah
```

## Menyajian data dari backend (opsional)

Saat ini JSON disajikan statis dari `public/data/ds/` (opsi 2 kontrak DS). Jika nanti backend menyajikannya lewat endpoint, cukup set `VITE_DATA_URL` di `.env` ke alamat endpoint (mis. `VITE_DATA_URL=https://api.contoh.com/api/v1/ds`) — komponen tidak perlu diubah selama format JSON-nya sama. Kontrak format: `data-science/docs/API_CONTRACT_DS_usulan.md`.

## Untuk halaman detail produk

```tsx
<RelatedProducts productId={product.id} data={recommendations} limit={5} />
```

`product.id` adalah ID integer produk (nomor urut list produk UMKM 1–80), sesuai `docs/SCHEMA_CONTRACT.md` bagian "Kontrak ID Produk (Data Science)".

Warna tema dashboard didefinisikan sebagai token `@theme` di `src/styles.css` (navy, brand, series, ink, dst.) sehingga tidak bertabrakan dengan tema katalog.
