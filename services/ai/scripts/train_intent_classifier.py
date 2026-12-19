import json
import re
from pathlib import Path
import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

SERVICE_DIR = Path(__file__).resolve().parents[1]
DATASET_CSV = SERVICE_DIR / "data" / "training" / "intent_dataset.csv"
MODEL_PATH = SERVICE_DIR / "models" / "intent_classifier.joblib"
REPORT_PATH = SERVICE_DIR / "data" / "training" / "intent_eval_report.json"

# 1. Dataset percakapan pelanggan berbasis katalog CV. Mitra Mulia Teknik (30 per kelas)
RAW_DATA = {
    "tanya_produk_sparepart": [
        "ada saringan oli buat kompresor atlas copco",
        "jual oil filter merek shark atau tanabe gak",
        "cari air filter buat kaeser ready stok?",
        "punya element separator untuk kompresor arcomp",
        "oli screw compressor ecooil coolant 424xa ada?",
        "stok oli atlas copco ndurance sama oli kaeser",
        "butuh auto drain valve selenoid listrik buat tangki",
        "ada controller compressor mam 860 atau mam 880",
        "jual thermostat compressor ingersoll rand dan sullair",
        "mechanical seal buat kompresor screw kaeser ada?",
        "cari pressure sensor compressor kaeser",
        "ada pressure switch buat kompresor udara",
        "prefilter afterfilter ukuran 0,01 sama 0,1 ready?",
        "punya prefilter kode dd145 atau fd145",
        "sparepart buat unit atlas copco ga37vsd ada apa aja",
        "bisa carikan filter untuk mesin hitachi osp37",
        "ada suku cadang kompresor airman sas22",
        "piston air filter set buat kompresor piston ready?",
        "element separator nakahara sama ion 100hp ada",
        "jual oli hitachi buat kompresor screw",
        "ada thermostat untuk kompresor ecoair",
        "butuh auto drain valve filter tangki otomatis",
        "sparepart kompresor kobelco kst75 tersedia gak",
        "cari seal mekanis poros kompresor kaeser",
        "kalau kompresor linghein l22d ada filternya?",
        "oli coolant 426xa buat mesin screw ready stok?",
        "punya part untuk bellair aed22a atau ceccato csb20",
        "filter talvzg sama filter udara kaeser ada",
        "jual katup pembuangan air otomatis solenoid",
        "ada komponen controller mam 860 untuk unit kompresor",
        "cari thermostat kaeser tipe sk dan minta harga referensi katalog",
        "ada element separator sullair untuk unit ls10",
        "butuh filter kompresor ecoair kode part tidak terbaca",
        "jual sparepart kompresor shark oil filter",
    ],
    "layanan_servis": [
        "apakah melayani jasa servis kompresor screw di pabrik",
        "bisa panggil teknisi untuk maintenance rutin atlas copco",
        "layanan overhaul kompresor kaeser tersedia gak",
        "mau tanya jadwal kunjungan teknisi untuk cek unit",
        "apakah terima jasa ganti oli dan filter kompresor di lokasi",
        "bengkel melayani perbaikan kompresor industri area surabaya?",
        "bisa bantu instalasi dan setting controller mam 860",
        "ada layanan kontrak servis berkala untuk kompresor pabrik",
        "teknisi bisa datang survey unit kompresor di gudang kami?",
        "terima jasa rekondisi atau servis air end kompresor screw",
        "apakah bisa bongkar pasang mechanical seal di tempat",
        "layanan perawatan kompresor hitachi dan kobelco ada?",
        "bisa minta jadwal teknisi buat pengecekan tekanan udara",
        "apakah melayani servis kompresor piston dan rotary vane",
        "mau konsultasi jadwal maintenance berkala mesin kompresor",
        "jasa pemasangan prefilter dan afterfilter jalur udara ada?",
        "bisa panggil teknisi ke kawasan industri rungkut",
        "apakah menerima servis panggilan luar kota jawa timur",
        "layanan pembersihan cooler dan ganti coolant kompresor ada?",
        "bisa bantu pengecekan sistem kelistrikan panel kompresor",
        "apakah tersedia jasa kalibrasi pressure sensor dan switch",
        "mau tanya cakupan layanan bengkel mitra mulia teknik",
        "teknisi siap datang hari sabtu untuk maintenance mesin?",
        "bisa bantu pemasangan auto drain valve di tangki udara",
        "layanan general check up kompresor screw berapa lama",
        "apakah bengkel melayani perbaikan unit airman dan sullair",
        "bisa minta tim teknisi cek kebocoran jalur pipa angin",
        "terima jasa servis rutin kompresor industri 37 kw?",
        "apakah ada garansi untuk pekerjaan servis teknisi",
        "mau tanya layanan perawatan berkala kompresor udara",
        "apakah bisa rental kompresor industri untuk proyek sementara",
        "saya butuh sewa air compressor selama unit utama diperbaiki",
        "bagaimana syarat penyewaan peralatan industri di MMT",
        "tersedia layanan sewa kompresor untuk kebutuhan produksi bulanan",
    ],
    "prosedur_pemesanan": [
        "bagaimana cara pesan sparepart di mitra mulia teknik",
        "kalau mau order oil filter dan kirim foto nameplate kemana",
        "prosedur pembelian lewat po perusahaan gimana ya",
        "apakah bisa kirim barang ke luar pulau pakai ekspedisi",
        "cara konfirmasi kecocokan nomor part sebelum beli",
        "metode pembayaran apa saja yang diterima untuk order part",
        "bisa terbitkan invoice dan faktur pajak untuk pembelian pt",
        "kalau mau ambil barang langsung ke toko alamatnya dimana",
        "berapa lama estimasi pengiriman setelah transfer pembayaran",
        "apakah harus kirim foto label kompresor dulu sebelum order",
        "cara minta penawaran harga resmi atau quotation gimana",
        "bisa bayar pakai transfer bank perusahaan untuk order oli",
        "format pemesanan sparepart lewat whatsapp seperti apa",
        "apakah barang ready stok bisa langsung dikirim hari ini",
        "bagaimana alur pemesanan kalau kode part belum diketahui",
        "bisa kirim via kargo atau kurir instan area surabaya",
        "syarat pengajuan penawaran harga untuk pengadaan pabrik",
        "kalau order banyak dapat harga grosir dan cara pesannya gimana",
        "apakah ada minimal order untuk pembelian filter dan oli",
        "gimana cara cek ketersediaan stok sebelum terbit po",
        "langkah pemesanan unit atau suku cadang kompresor",
        "bisa minta katalog resmi dan kontak admin penjualan",
        "apakah melayani pengiriman dengan packing kayu",
        "bagaimana prosedur retur jika ukuran part tidak sesuai",
        "mau tanya jam operasional admin untuk proses order",
        "cara hubungi sales untuk negosiasi penawaran harga",
        "apakah pemesanan harus dp dulu untuk barang indent",
        "kirim foto pelat identitas mesin ke nomor wa yang mana",
        "proses transaksi pembelian sparepart di sini lewat mana",
        "bisa bantu buatkan penawaran untuk kebutuhan 5 unit filter",
        "bagaimana cara pre order kompresor custom kapasitas 75 kw",
        "minta penawaran unit kompresor dengan spesifikasi khusus melalui PO",
        "alamat kantor MMT di Pakal Surabaya untuk konsultasi unit custom dimana",
        "apakah bisa pesan awal unit industri custom sesuai kebutuhan proyek",
    ],
    "keluhan_teknis_berat": [
        "kompresor saya overheat dan mati mendadak terus",
        "oli keluar banyak dari saluran udara bertekanan kenapa ya",
        "mesin kompresor screw bunyi kasar dan bergetar keras",
        "tekanan angin tidak mau naik padahal motor berputar",
        "muncul alarm high temperature di layar controller mam 860",
        "kompresor bocor oli parah di bagian poros seal",
        "mesin sering trip mcb setiap kali mulai loading",
        "udara yang keluar bercampur air dan oli sangat banyak",
        "kompresor tidak mau start sama sekali setelah mati lampu",
        "suhu kerja kompresor naik sampai 110 derajat celcius",
        "angin keluar kecil sekali dan tekanan drop terus",
        "ada bau terbakar dari dalam panel kontrol kompresor",
        "katup pembuangan macet air menumpuk penuh di tangki",
        "kompresor unloading terus tidak mau mengisi tekanan",
        "oli cepat habis padahal baru diganti minggu lalu",
        "motor kompresor berdengung tapi tidak mau berputar",
        "error sensor tekanan muncul terus di display kaeser",
        "kompresor mati total dan indikator alarm merah menyala",
        "keluar asap putih dari bagian air end saat beroperasi",
        "tekanan tangki melebihi batas dan safety valve terbuka",
        "mesin kompresor susah hidup saat pagi hari",
        "kebocoran angin cukup deras di dekat blok separator",
        "controller blank tidak tampil angka tekanan sama sekali",
        "kompresor berisik seperti besi bergesekan di dalam",
        "suhu oli terlalu panas padahal kipas pendingin nyala",
        "air end macet tidak bisa diputar manual",
        "solenoid valve tidak mau membuka saat kompresor load",
        "tekanan angin naik turun tidak stabil bikin mesin produksi stop",
        "oli berubah warna jadi putih susu tercampur air",
        "mesin mati sendiri setiap 15 menit operasi karena panas",
        "kompresor trip berulang setelah controller menampilkan alarm tekanan",
        "tercium bau gosong dari motor dan panel kompresor",
        "air end macet dan poros kompresor bergetar keras saat dinyalakan",
        "tekanan drop disertai kebocoran oli besar pada separator",
    ],
}

FILLER_WORDS = {
    "yang", "yg", "di", "ke", "dari", "ini", "itu", "dan", "atau",
    "dengan", "dgn", "dg", "nya", "sih", "dong", "deh", "min", "kak",
    "pak", "mas", "gan", "ya", "yah", "untuk", "buat", "pada", "dalam",
}


def preprocess_text(text: str) -> str:
    text = text.lower().strip()
    # Normalisasi singkatan umum WhatsApp
    text = re.sub(r"\bgak\b|\bga\b|\bnggak\b|\btdk\b", "tidak", text)
    text = re.sub(r"\bgimana\b|\bgmn\b", "bagaimana", text)
    text = re.sub(r"\bwa\b", "whatsapp", text)
    # Hapus tanda baca kecuali alfanumerik dan spasi
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    tokens = [t for t in text.split() if t not in FILLER_WORDS]
    return " ".join(tokens)


def main():
    # 1. Susun DataFrame & simpan dataset ke CSV
    rows = []
    # Use catalog vocabulary so examples stay aligned with the actual inventory.
    catalog_path = SERVICE_DIR / "data" / "catalog" / "mmt_products_clean.json"
    catalog_terms = []
    if catalog_path.exists():
        with catalog_path.open(encoding="utf-8") as catalog_file:
            catalog_terms = json.load(catalog_file)
    for intent, source_utterances in RAW_DATA.items():
        utterances = list(source_utterances)
        if intent == "tanya_produk_sparepart" and catalog_terms:
            catalog_names = list(dict.fromkeys(
                str(item.get("nama", "")).strip() for item in catalog_terms if item.get("nama")
            ))
            if len(catalog_names) >= 2:
                utterances[-2:] = [
                    f"ada {catalog_names[0]} untuk kompresor?",
                    f"cari {catalog_names[1]} buat unit saya",
                ]
        for text in utterances:
            rows.append({"text": text, "intent": intent})

    # The curated 34-per-class set is intentionally stable and already contains
    # real brands/parts; validate its size and balance before training.

    df = pd.DataFrame(rows)
    assert len(df) == 136 and df["intent"].value_counts().eq(34).all()
    DATASET_CSV.parent.mkdir(parents=True, exist_ok=True)
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(DATASET_CSV, index=False, encoding="utf-8")

    print("=== Distribusi Kelas Dataset ===")
    print(df["intent"].value_counts())
    print(f"Total sampel: {len(df)}\n")

    # 2. Preprocessing & Split Train/Test (80:20 Stratified)
    df["clean_text"] = df["text"].apply(preprocess_text)
    X_train, X_test, y_train, y_test = train_test_split(
        df["clean_text"],
        df["intent"],
        test_size=0.20,
        random_state=42,
        stratify=df["intent"],
    )

    # 3. Definisi 2 Model Pembanding
    candidates = {
        "Logistic Regression": Pipeline([
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
            ("clf", LogisticRegression(C=2.0, max_iter=1000, random_state=42)),
        ]),
        "LinearSVC": Pipeline([
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
            ("clf", LinearSVC(C=1.0, random_state=42)),
        ]),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    results = {}
    best_name = None
    best_f1 = -1.0
    best_model = None

    print("=== Hasil Perbandingan Model ===")
    for name, pipeline in candidates.items():
        cv_scores = cross_val_score(pipeline, X_train, y_train, cv=cv, scoring="f1_macro")
        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)

        acc = accuracy_score(y_test, y_pred)
        macro_f1 = f1_score(y_test, y_pred, average="macro")

        results[name] = {
            "cv_macro_f1_mean": round(float(cv_scores.mean()), 4),
            "cv_macro_f1_std": round(float(cv_scores.std()), 4),
            "test_accuracy": round(float(acc), 4),
            "test_macro_f1": round(float(macro_f1), 4),
        }

        print(f"\nModel: {name}")
        print(f"- 5-Fold CV Macro F1 : {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})")
        print(f"- Test Accuracy      : {acc:.4f}")
        print(f"- Test Macro F1      : {macro_f1:.4f}")
        print(classification_report(y_test, y_pred, digits=4))

        if macro_f1 >= best_f1:
            best_f1 = macro_f1
            best_name = name
            best_model = pipeline

    # 4. Latih ulang model terbaik pada seluruh data & simpan artefak
    best_model.fit(df["clean_text"], df["intent"])
    joblib.dump(
        {"model_name": best_name, "pipeline": best_model, "filler_words": list(FILLER_WORDS)},
        MODEL_PATH,
    )

    report_payload = {
        "dataset_total": len(df),
        "class_distribution": df["intent"].value_counts().to_dict(),
        "selected_model": best_name,
        "comparison": results,
    }
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report_payload, f, indent=2, ensure_ascii=False)

    print(f"Model terbaik '{best_name}' disimpan ke: {MODEL_PATH}")
    print(f"Laporan evaluasi disimpan ke: {REPORT_PATH}")


if __name__ == "__main__":
    main()
