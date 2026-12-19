# Referensi kesetaraan: prediksi sentimen memakai model ASLI (joblib) di Python.
#
#   python data-science/verify_sentimen_parity.py
#
# Script ini menulis hasil Python ke file sementara, menjalankan sisi TypeScript
# (verify_sentimen_parity.ts) dengan tsx, lalu membandingkan label + probabilitas.
# Lolos bila semua label identik dan selisih skor <= 1e-6.
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import warnings
from pathlib import Path

import joblib
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from export_sentimen_model import (  # noqa: E402
    LABEL_MAP,
    MODEL_JOBLIB,
    ROOT,
    ambil_preprocessing_dari_notebook,
)

warnings.filterwarnings("ignore")

TS_SCRIPT = ROOT / "data-science" / "verify_sentimen_parity.ts"
DATASET = ROOT / "Dataset_Sentimen_CV_Mitra_Mulia_Teknik_1200_Review.xlsx"
TOLERANSI = 1e-6


def teks_uji() -> list[str]:
    """Campuran: review asli dari tiap kelas + kasus khusus (URL, angka, huruf besar, aneh)."""
    import pandas as pd

    df = pd.read_excel(DATASET, engine="openpyxl")
    teks: list[str] = []
    for label in ["Positif", "Netral", "Negatif"]:
        teks.extend(df.loc[df["sentimen"] == label, "teks_review"].head(4).tolist())
    teks.extend([
        "Pelayanan sangat baik, teknisi datang tepat waktu!",
        "https://contoh.com/pesan?produk=filter barang rusak parah",
        "JELEK BANGET!!! Barang tidak sesuai, uang tidak kembali 100%",
        "Barang diterima dalam kondisi baik, masih tahap uji coba unit.",
        "asdfghjkl kata tidak dikenal sama sekali zxcvbnm",
        "Pengiriman molor 3 hari dari jadwal yang disepakati.",
        "  ",
    ])
    return teks


def prediksi_python(bundle: dict, fungsi_preprocess, teks: str) -> dict:
    """Jalur identik dengan notebook: preprocess -> tfidf -> predict_proba -> threshold."""
    vektor = bundle["vectorizer"].transform([fungsi_preprocess(teks)])
    proba = bundle["model"].predict_proba(vektor)[0]
    kelas = [str(k) for k in bundle["labels"]]
    th = np.array([float(bundle["thresholds"][k]) for k in kelas])

    lolos = proba >= th
    if lolos.any():
        urut = np.argsort(proba)[::-1]
        pilih = next(i for i in urut if lolos[i])
    else:
        pilih = int(np.argmax(proba))

    return {
        "label": LABEL_MAP[kelas[pilih]],
        "label_id": kelas[pilih],
        "score": float(proba[pilih]),
        "proba": [float(x) for x in proba],
    }


def main() -> int:
    if not MODEL_JOBLIB.exists():
        print(f"Model tidak ditemukan: {MODEL_JOBLIB}")
        return 1

    bundle = joblib.load(MODEL_JOBLIB)
    prep = ambil_preprocessing_dari_notebook()
    teks = teks_uji()

    referensi = [prediksi_python(bundle, prep["fungsi"], t) for t in teks]

    with tempfile.TemporaryDirectory(dir=ROOT / "data-science") as tmp:
        ref_path = Path(tmp) / "ref.json"
        out_path = Path(tmp) / "ts.json"
        ref_path.write_text(json.dumps({"texts": teks}), encoding="utf-8")

        proses = subprocess.run(
            ["node", "--import", "tsx", str(TS_SCRIPT), str(ref_path), str(out_path)],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        print(proses.stdout.strip())
        if proses.returncode != 0:
            print("Sisi TypeScript gagal:", proses.stderr, file=sys.stderr)
            return proses.returncode

        hasil_ts = json.loads(out_path.read_text(encoding="utf-8"))

    print(f"{'#':>3} {'label':<8} {'python':>10} {'typescript':>12} {'selisih':>10}  status")
    print("-" * 62)
    gagal = 0
    for i, (t, ref, ts) in enumerate(zip(teks, referensi, hasil_ts), start=1):
        selisih = abs(ref["score"] - ts["score"])
        label_ok = ref["label"] == ts["label"]
        score_ok = selisih <= TOLERANSI
        ok = label_ok and score_ok
        gagal += 0 if ok else 1
        print(
            f"{i:>3} {ref['label']:<8} {ref['score']:>10.6f} {ts['score']:>12.6f} "
            f"{selisih:>10.2e}  {'OK' if ok else 'GAGAL'}"
        )
        if not ok:
            print(f"    teks   : {t[:80]}")
            print(f"    label  : python={ref['label']} ts={ts['label']}")

    print("-" * 62)
    if gagal:
        print(f"GAGAL: {gagal}/{len(teks)} teks tidak cocok.")
        return 1
    print(f"LOLOS: {len(teks)}/{len(teks)} teks identik (label sama, selisih skor <= {TOLERANSI:g}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
