# Ekspor model sentimen (joblib) dari notebook Colab menjadi JSON yang bisa dibaca server Node.
#
# Jalankan sekali setelah notebook 04_sentimen_review.ipynb menghasilkan model baru:
#   python data-science/export_sentimen_model.py
#
# Kamus preprocessing (NORMALISASI / STOPWORDS / preprocess_text) diambil langsung dari cell
# notebook supaya tidak ada duplikasi sumber kebenaran antara Colab dan server.
from __future__ import annotations

import json
import re
import warnings
from datetime import datetime, timezone
from pathlib import Path

import joblib

warnings.filterwarnings("ignore", category=UserWarning)

ROOT = Path(__file__).resolve().parent.parent
NOTEBOOK = ROOT / "data-science" / "04_sentimen_review.ipynb"
MODEL_JOBLIB = ROOT / "data-science" / "outputs" / "model_sentimen.joblib"
OUTPUT = ROOT / "src" / "server" / "sentiment" / "model.json"

# Label model (ID) -> nilai enum sentiment_label di database.
LABEL_MAP = {"Positif": "positive", "Netral": "neutral", "Negatif": "negative"}


def ambil_preprocessing_dari_notebook() -> dict:
    """Eksekusi cell notebook yang memuat kamus normalisasi/stopword (hanya cell itu)."""
    nb = json.loads(NOTEBOOK.read_text(encoding="utf-8"))
    for cell in nb["cells"]:
        if cell["cell_type"] != "code":
            continue
        sumber = "".join(cell["source"])
        if "NORMALISASI = {" in sumber and "def preprocess_text" in sumber:
            ruang: dict = {}
            # batasi eksekusi hanya sampai akhir kamus + stopword + fungsi (seluruh cell aman:
            # isinya impor re, konstanta, dan definisi fungsi tanpa efek samping)
            exec(compile(sumber, str(NOTEBOOK), "exec"), ruang)
            return {
                "normalisasi": ruang["NORMALISASI"],
                "stopwords": sorted(ruang["STOPWORDS"]),
                "fungsi": ruang["preprocess_text"],
            }
    raise RuntimeError("Cell preprocessing tidak ditemukan di notebook.")


def main() -> None:
    bundle = joblib.load(MODEL_JOBLIB)
    vectorizer = bundle["vectorizer"]
    model = bundle["model"]
    prep = ambil_preprocessing_dari_notebook()

    kelas = [str(k) for k in bundle["labels"]]
    for k in kelas:
        if k not in LABEL_MAP:
            raise RuntimeError(f"Label tak dikenal: {k}")

    payload = {
        "meta": {
            "source": str(MODEL_JOBLIB.relative_to(ROOT)).replace("\\", "/"),
            "notebook": str(NOTEBOOK.relative_to(ROOT)).replace("\\", "/"),
            "exported_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "metrics": bundle["metrics"],
        },
        "tfidf": {
            "ngram_range": list(vectorizer.ngram_range),
            "sublinear_tf": bool(vectorizer.sublinear_tf),
            "norm": vectorizer.norm,
            "vocabulary": {str(k): int(v) for k, v in vectorizer.vocabulary_.items()},
            "idf": [float(x) for x in vectorizer.idf_],
        },
        "naive_bayes": {
            "alpha": float(model.alpha),
            "classes": kelas,
            "class_log_prior": [float(x) for x in model.class_log_prior_],
            "feature_log_prob": [
                [float(x) for x in row] for row in model.feature_log_prob_
            ],
        },
        "thresholds": {str(k): float(v) for k, v in bundle["thresholds"].items()},
        "labels": kelas,
        "label_map": {k: LABEL_MAP[k] for k in kelas},
        "preprocess": {
            "normalisasi": {str(k): str(v) for k, v in prep["normalisasi"].items()},
            "stopwords": prep["stopwords"],
        },
        "config": bundle["config"],
    }

    # konsistensi bentuk
    n_fitur = len(payload["tfidf"]["vocabulary"])
    assert len(payload["tfidf"]["idf"]) == n_fitur
    assert all(len(row) == n_fitur for row in payload["naive_bayes"]["feature_log_prob"])
    assert set(payload["thresholds"]) == set(kelas)

    # uji cepat: fungsi notebook vs representasi yang diekspor
    contoh = "Pelayanan teknisi sangat membantu, barang sesuai pesanan."
    bersih = prep["fungsi"](contoh)
    vektor = vectorizer.transform([bersih])
    proba = model.predict_proba(vektor)[0]
    print("Uji cepat:", {str(k): round(float(p), 4) for k, p in zip(model.classes_, proba)})
    print(f"Vocabulary: {n_fitur} fitur | kelas: {kelas}")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    ukuran = OUTPUT.stat().st_size / 1024
    print(f"Tertulis: {OUTPUT.relative_to(ROOT)} ({ukuran:.1f} KB)")


if __name__ == "__main__":
    main()
