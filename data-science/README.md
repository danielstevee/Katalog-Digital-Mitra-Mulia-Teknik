# Data Science — Katalog Digital CV. Mitra Mulia Teknik

Capstone Asah 2026 (Dicoding × GoTo) · Tim **A26-CS121** · Bagian Data Science

| | Link |
|---|---|
| Dashboard admin (React, di web katalog) | route `/admin/dashboard` di repo ini |
| Repositori awal (arsip lengkap, termasuk dataset & EDA) | https://github.com/HorasioGit/capstone-mmt-data-science.git |

> **Lokasi kode.** Dashboard admin React ada di `src/features/admin-dashboard/` dan tampil di route `/admin/dashboard`. Hasil model disajikan sebagai JSON statis di `public/data/ds/`, sehingga web tidak membutuhkan server backend khusus untuk dashboard.

> **Catatan data.** Nama, kategori, dan deskripsi produk berasal dari UMKM. Data pelanggan, armada mesin, pesanan, harga, dan ulasan adalah **data sintetis** buatan tim karena UMKM belum memiliki catatan digital. Semua angka hasil analisis dan model adalah ilustrasi metode, **bukan** kondisi bisnis sebenarnya CV. Mitra Mulia Teknik.

---

## 1. Peran Data Science

CV. Mitra Mulia Teknik (Surabaya) menjual unit kompresor, filter, oli, dan sparepart, serta melayani servis kompresor. Pertanyaan pelanggan masuk lewat WhatsApp dan dijawab manual, sehingga balasan sering lambat dan pertanyaan yang sama terulang.

Bagian Data Science menyediakan:

1. **Rekomendasi produk** untuk halaman detail katalog.
2. **Prediksi risiko pesanan batal** untuk menunjukkan prioritas balasan inquiry.
3. **Dashboard admin** ringkas untuk pemilik usaha: permintaan pelanggan, rekomendasi, dan risiko batal.
4. **Klasifikasi sentimen ulasan** (positif/netral/negatif) yang otomatis mengisi ringkasan sentimen di dashboard admin.

## 2. Struktur Folder

```
data-science/
├── 02_rekomendasi.ipynb          kode & evaluasi model rekomendasi produk
├── 03_prediksi_batal.ipynb       kode & evaluasi model risiko batal
├── 04_sentimen_review.ipynb      kode pembuatan dataset, pelatihan & evaluasi model sentimen (Colab / lokal)
├── export_sentimen_model.py      ekspor model joblib -> src/server/sentiment/model.json
├── verify_sentimen_parity.py     uji kesetaraan prediksi Python vs TypeScript (pemanggil sisi TS)
├── verify_sentimen_parity.ts     sisi TypeScript dari uji kesetaraan
├── outputs/                      artifact model (joblib, CSV, JSON)
├── docs/
│   ├── ADMIN_DASHBOARD.md        penjelasan dashboard admin React
│   └── API_CONTRACT_DS_usulan.md kontrak data untuk tim full-stack
├── requirements.txt
└── README.md
```

Folder `Dataset/` (data mentah, generator, dan EDA), notebook `01_eda.ipynb`, serta dashboard Streamlit **tidak disertakan lagi** agar repositori lebih ringan. Semuanya tetap tersedia di repositori arsip di atas. Pengecualian: dataset sentimen `Dataset_Sentimen_CV_Mitra_Mulia_Teknik_1200_Review.xlsx` (sintetis bebas kebocoran template, 101 KB, dibangun langsung di dalam `04_sentimen_review.ipynb`) disertakan di **root repo** agar notebook 04 bisa dijalankan ulang.

## 3. Model Rekomendasi Produk (`02_rekomendasi.ipynb`)

Saat pelanggan membuka halaman produk $a$, sistem menampilkan $K = 5$ produk/jasa terkait. Data dibagi **berdasarkan waktu**: latih Jan 2025 – Mei 2026, validasi Jun – Agu 2026 (untuk tuning), uji Sep – Nov 2026. Untuk setiap pesanan uji berisi ≥ 2 item, setiap produk di pesanan itu dianggap halaman yang dibuka, dan item lain di pesanan yang sama menjadi item relevan $R_a$:

$$\text{Precision@}K = \frac{|L_a \cap R_a|}{K}, \qquad \text{Recall@}K = \frac{|L_a \cap R_a|}{|R_a|}, \qquad \text{Coverage} = \frac{|\bigcup_a L_a|}{\text{jumlah item}}$$

Metrik tambahan **salah merek**: persentase halaman yang menampilkan part dari merek yang tidak cocok.

### Perbandingan model (data uji)

| Model | Precision@5 | Recall@5 | HitRate@5 | Coverage | Salah merek |
|---|---|---|---|---|---|
| Popularitas (baseline) | 0,237 | 0,445 | 0,716 | 0,071 | 0% |
| Co-occurrence (count) | 0,302 | 0,576 | 0,785 | 0,400 | 0% |
| Content-based (TF-IDF) | 0,048 | 0,091 | 0,229 | 0,894 | 65% |
| Hybrid α = 0,9 tanpa aturan merek | 0,304 | 0,582 | 0,790 | 0,741 | 18% |
| **Hybrid α = 0,9 + aturan merek (dipilih)** | **0,304** | **0,582** | **0,790** | **0,588** | **0%** |

Skor hybrid:

$$s(a,b) = \alpha \cdot \frac{s_{\text{cooc}}(a,b)}{\max_{b'} s_{\text{cooc}}(a,b')} + (1-\alpha)\cdot s_{\text{content}}(a,b)$$

### Alasan pemilihan

Hybrid + aturan merek memiliki recall dan hit rate setara model terbaik, coverage jauh di atas baseline, tetap memberi rekomendasi untuk produk yang belum pernah dipesan (cold start), dan tidak pernah menampilkan part salah merek.

### Peningkatan kinerja dan feature engineering

- **Tuning:** normalisasi co-occurrence (count, confidence, cosine) dan bobot $\alpha$ (0–1) disetel di data validasi; terpilih count dan $\alpha = 0{,}9$.
- **Aturan merek:** menurunkan rekomendasi salah merek dari 18% menjadi 0% tanpa mengurangi recall.
- **Backoff subkategori:** produk cold start meminjam pola produk sejenis, sehingga unit kompresor baru tetap direkomendasikan jasa instalasi dan prefilter.

Hasil: `outputs/product_recommendations.csv` (79 produk × 10 rekomendasi, dengan alasan).

## 4. Model Prediksi Risiko Batal (`03_prediksi_batal.ipynb`)

Klasifikasi biner: apakah inquiry berakhir **batal (1)** atau **selesai (0)**. Fitur hanya memakai informasi yang diketahui saat inquiry masuk (jenis pesanan, nilai, jam, hari, profil pelanggan) ditambah waktu respon untuk simulasi. Data dibagi berdasarkan waktu dengan periode yang sama seperti model rekomendasi.

### Keseimbangan kelas

Sekitar 25% pesanan batal (rasio ±1 : 3). Penanganan:

1. Metrik utama **F1-score kelas batal**, bukan akurasi.
2. `class_weight="balanced"` dengan bobot $w_c = n / (2 n_c)$, yaitu 0,67 (selesai) dan 2,0 (batal). Pada data validasi, F1 Logistic Regression naik dari 0,07 menjadi 0,35.
3. Threshold disetel di data validasi, dibatasi agar maksimal 40% inquiry ditandai berisiko.
4. Skor dikoreksi ke proporsi kelas asli agar bisa dibaca sebagai peluang (rata-rata prediksi 24,5% vs aktual 24,9%).

### Perbandingan model (data uji)

| Model | F1 (batal) | Precision | Recall | ROC-AUC | PR-AUC |
|---|---|---|---|---|---|
| Dummy (kelas mayoritas) | 0,000 | 0,000 | 0,000 | 0,500 | 0,249 |
| Aturan: respon > 12 jam | 0,358 | 0,395 | 0,327 | 0,581 | 0,297 |
| Logistic Regression | 0,423 | 0,282 | 0,846 | 0,632 | 0,335 |
| Random Forest | 0,423 | 0,366 | 0,500 | 0,652 | 0,370 |
| **Gradient Boosting (dipilih)** | **0,476** | **0,374** | **0,654** | **0,660** | **0,385** |

Gradient Boosting dipilih karena F1 dan ROC-AUC tertinggi, dengan selisih ROC-AUC lebih dari 0,02 dibanding Logistic Regression.

### Feature engineering dan tuning

| Kelompok fitur (validasi) | ROC-AUC GB | ROC-AUC LR |
|---|---|---|
| Dasar | 0,581 | 0,549 |
| + waktu masuk | 0,594 | 0,600 |
| + pelanggan | 0,586 | 0,580 |
| + riwayat pelanggan | 0,545 | 0,573 |
| + waktu respon | 0,618 | 0,619 |
| **Semua tanpa riwayat (dipakai)** | **0,644** | **0,627** |

Waktu respon adalah fitur paling berpengaruh. Fitur riwayat pelanggan justru menurunkan skor sehingga tidak dipakai. Hyperparameter (`C`; `max_depth`, `learning_rate`, `max_iter`) disetel dengan grid di data validasi.

### Keterbatasan

ROC-AUC berada di kisaran menengah karena sebagian pembatalan memang acak (harga, stok, kebutuhan berubah). Model dilatih dengan data sintetis dan perlu dilatih ulang dengan data inquiry asli sebelum dipakai untuk keputusan nyata.

## 5. Model Sentimen Review (`04_sentimen_review.ipynb`)

Mengklasifikasikan ulasan konsumen menjadi **Positif / Netral / Negatif**. Dataset
`Dataset_Sentimen_CV_Mitra_Mulia_Teknik_1200_Review.xlsx` (di root repo, sekaligus otomatis
dibangun di bagian 1 `04_sentimen_review.ipynb` bila belum ada): 1.200 ulasan berlabel seimbang
(Negatif 400, Netral 400, Positif 400) dengan kolom
`id_review, kategori_layanan, produk_terkait, teks_review, sentimen`.

### Pra-pemrosesan (tanpa stemming)

1. Lowercase; buang URL, angka, simbol, dan karakter tak terbaca.
2. Normalisasi kata tidak baku & bahasa WhatsApp (69 pasang kata single-token, mis. `nggak`/`gak` → `tidak`, `gercep` → `cepat`, `lemot` → `lambat`).
3. Buang stopword bahasa Indonesia (96 kata) — **kata negasi dipertahankan** (`tidak`, `kurang`, `belum`, `tanpa`) agar makna ulasan tidak terbalik.
4. Buang token ≤ 2 karakter.

Kamus preprocessing berada di cell notebook dan **dieksekusi ulang oleh `export_sentimen_model.py`**, sehingga Colab dan server memakai definisi yang sama.

### Model & evaluasi bebas kebocoran template

- Pembagian berbasis asal data (`id_review`) dengan verifikasi `assert` **0 kalimat ber-masking bocor lintas split**:
  - **Train (`1–840`, 70%):** 840 ulasan (280/kelas) dari 15 kelompok skenario terpisah (kalimat konteks muncul di ketiga kelas, mencakup gaya formal B2B, santai, slang, keluhan halus, dan sentimen campuran).
  - **Validation (`841–1020`, 15%):** 180 ulasan independen unik per baris (60/kelas).
  - **Test (`1021–1200`, 15%):** 180 ulasan independen unik per baris (60/kelas), tidak pernah disentuh saat tuning.
- TF-IDF unigram + bigram (4.434 fitur) + **Multinomial Naive Bayes** (`alpha = 0,1` hasil grid search pada validation).
- **Stratified Group K-Fold (5-fold)** pada `train + validation` (1.020 baris, 195 grup komponen kalimat terpisah): akurasi **0,8683 ± 0,0211**, F1 makro **0,8678 ± 0,0215**.
- Threshold per kelas disetel di validation (grid 0,35–0,75 langkah 0,05, margin 0,005): `Negatif=0,35`, `Netral=0,35`, `Positif=0,45` (fallback argmax bila tidak ada kelas lolos).
- Metrik lengkap ada di `outputs/metrics_sentimen.json`:
  - **Validation:** akurasi `0,8556` / F1 makro `0,8552` (default) → `0,8611` / `0,8607` (tuned).
  - **Test (180 ulasan unik):** akurasi `0,7889` / F1 makro `0,7890` (default) · `0,7889` / `0,7884` (tuned).
  - Angka ini **ilustratif** pada data sintetis bebas kebocoran template — tetap perlu dilatih ulang ketika data ulasan nyata UMKM terkumpul.

### Menjalankan (Google Colab)

Buka notebook di Colab lalu **Run all**; bila diminta, unggah file xlsx dari root repo. Notebook menghasilkan `outputs/model_sentimen.joblib` dan `outputs/metrics_sentimen.json`. Section IndoBert terakhir otomatis memakai GPU bila tersedia, selain itu jatuh ke CPU (kartu grafis AMD Radeon tidak didukung PyTorch di Windows).

### Integrasi ke web (full-stack)

```bash
python data-science/export_sentimen_model.py        # joblib -> src/server/sentiment/model.json
python data-science/verify_sentimen_parity.py       # wajib lalu setiap kali model diganti
pnpm db:backfill-sentiment                         # opsional: isi label feedback lama
```

- `src/server/sentiment/index.ts` meniru jalur inferensi notebook **in-process** di server Node (pra-pemrosesan → TF-IDF → Naive Bayes → threshold), sehingga tidak ada layanan Python tambahan yang perlu dideploy.
- Dipakai otomatis saat ulasan dikirim lewat link review (`API_CONTRACT.md` bagian 4.3) dan lewat endpoint `POST /api/v1/ai/sentiment` (bagian 6.1).
- `verify_sentimen_parity.py` membandingkan 19 teks (ulasan asli tiap kelas + kasus khusus seperti URL, huruf besar, kata tak dikenal) antara model joblib dan implementasi TypeScript; lolos bila semua label identik dan selisih probabilitas ≤ 1e-6.
- Jika model dilatih ulang: jalankan notebook → export → parity → `pnpm db:backfill-sentiment` (hanya untuk baris yang belum berlabel).

## 6. Dashboard Admin

Dashboard admin (read-only, bukan CMS) tersedia di route `/admin/dashboard`:

| Menu | Isi | Sumber data |
|---|---|---|
| Ringkasan | KPI, tren order per bulan, item terlaris, tingkat batal per lama respon. Filter periode dan kategori | `public/data/ds/dashboard.json` |
| Rekomendasi Produk | Cari produk, lihat produk dan jasa terkait beserta alasannya | `public/data/ds/recommendations.json` |
| Risiko Batal | Simulasi peluang batal menurut jenis pesanan, waktu masuk, dan lama respon; contoh daftar prioritas balasan | `public/data/ds/cancel_risk.json` |

Alur data:

```
outputs/ (hasil notebook 02 dan 03)  ──>  public/data/ds/*.json  ──>  React (/admin/dashboard)
```

Semua perhitungan dilakukan di Python pada saat notebook dijalankan. React hanya membaca file JSON, jadi **tidak ada server backend yang perlu diubah** dan dashboard langsung tampil di web.

JSON di `public/data/ds/` sudah final dan disertakan di repositori. Tidak ada langkah build data tambahan untuk sekadar menampilkan dashboard. Bila data atau model berubah, jalankan ulang notebook dengan dataset lengkap dari repositori arsip, lalu perbarui JSON tersebut.

Menjalankan web dari root repo:

```bash
pnpm dev
# buka http://localhost:3000/admin/dashboard
```

Detail teknis dashboard: [`docs/ADMIN_DASHBOARD.md`](docs/ADMIN_DASHBOARD.md).

## 7. Hasil Model (`outputs/`)

| File | Isi |
|---|---|
| `model_risiko_batal.joblib` | Pipeline lengkap model risiko batal (preprocessing + model), siap dimuat dengan `joblib` |
| `product_recommendations.csv` | 79 produk × 10 rekomendasi beserta skor dan alasan |
| `cancel_risk.json` | Metrik model, kurva simulasi, dan contoh prioritas inquiry |
| `model_comparison.csv` | Perbandingan model rekomendasi |
| `cancel_model_comparison.csv` | Perbandingan model risiko batal |
| `model_sentimen.joblib` | Bundle model sentimen (TF-IDF + Multinomial NB + threshold), diekspor ke `src/server/sentiment/model.json` |
| `metrics_sentimen.json` | Metrik model sentimen (akurasi, precision/recall/F1 per kelas, `best_alpha`, threshold) |

Contoh memuat model:

```python
import joblib

bundle = joblib.load("data-science/outputs/model_risiko_batal.joblib")
pipeline = bundle["pipeline"]
# pipeline.predict_proba(df)[:, 1] -> skor mentah
# gunakan bundle["prior_correction"] dan bundle["threshold_probability"]
# sesuai 03_prediksi_batal.ipynb untuk mengubahnya menjadi peluang batal.
```

## 8. Cara Tim Lain Memakai Hasil DS

| Untuk | File | Cara pakai |
|---|---|---|
| Full-stack (rekomendasi katalog) | `public/data/ds/recommendations.json` + `src/features/admin-dashboard/components/RelatedProducts.tsx` | `<RelatedProducts productId={product.id} data={recommendations} limit={5} />` di halaman detail produk |
| Full-stack (versi tabel) | `outputs/product_recommendations.csv` | Import ke Supabase, query `WHERE product_id = :id ORDER BY rank` |
| Full-stack (dashboard admin) | `src/features/admin-dashboard/` | Sudah terpasang sebagai route `/admin/dashboard` |
| Backend (data & ID produk) | `public/data/ds/recommendations.json` (array `products` dan `services`) | `id` = nomor urut list UMKM 1–80, jasa 1–6; wajib sama dengan `products.id` saat seed, lihat `docs/SCHEMA_CONTRACT.md` |
| Backend (sentimen ulasan) | `src/server/sentiment/` (dihasilkan `export_sentimen_model.py`) | Sudah terpasang: otomatis saat submit feedback dan di `POST /api/v1/ai/sentiment` |
| Analisis semantic search | Repositori arsip Data Science (`Dataset/data/items.csv`, `reviews.csv`) | File dataset tidak lagi disertakan di repo ini |

Kesepakatan format data dan ID: [`docs/API_CONTRACT_DS_usulan.md`](docs/API_CONTRACT_DS_usulan.md).

## 9. Catatan Dataset

Dataset mentah dan notebook EDA dipindahkan keluar repo ini untuk mengurangi ukuran. Notebook `02_rekomendasi.ipynb` dan `03_prediksi_batal.ipynb` disimpan sebagai dokumentasi kode dan evaluasi model, tetapi **tidak dapat dijalankan ulang** tanpa mengembalikan folder `Dataset/data/` (format kolom sama seperti di repositori arsip). Notebook `04_sentimen_review.ipynb` **dapat dijalankan ulang secara mandiri** (cukup jalankan di Colab atau lokal; bagian 1 otomatis membangun `Dataset_Sentimen_CV_Mitra_Mulia_Teknik_1200_Review.xlsx` bila file belum tersedia).

Untuk mengganti data sintetis dengan data asli di masa depan:

1. Kumpulkan data dengan kolom yang sama seperti `orders.csv` dan `order_items.csv`.
2. Jalankan ulang notebook 02 dan 03.
3. Perbarui `public/data/ds/*.json` agar dashboard dan halaman katalog memakai hasil terbaru.

## 10. Library

Python: pandas, numpy, scikit-learn, matplotlib, joblib, jupyter.

Dashboard: React, Tailwind CSS, Recharts (sudah menjadi dependensi web).

Tidak ada dataset publik atau API model eksternal yang dipakai di bagian Data Science.
