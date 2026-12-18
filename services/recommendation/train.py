"""
Hitung ulang skor "sering dicari bersama" (co-occurrence).

Hasilnya disimpan ke:
  --source postgres : tabel recommendation_artifacts (baris name='cooc') di database web
  --source csv      : file artifacts/cooc.json (untuk mencoba di laptop; file ini juga dipakai
                      layanan sebagai cadangan selama tabel masih kosong)

Dijalankan berkala (misalnya tiap malam lewat GitHub Actions). Produk baru tidak perlu
menunggu script ini: API tetap memberi rekomendasi lewat kemiripan konten.

Sumber data:
  csv       : hanya pola awal (pesanan simulasi bengkel, data/prior_baskets.csv)
  postgres  : pola awal + riwayat asli dari tabel product_events (DATABASE_URL); satu sesi
              pengunjung = satu "keranjang". Riwayat asli DITAMBAHKAN ke pola awal, sehingga makin
              banyak kunjungan, makin dominan pola asli. Set USE_PRIOR=false untuk memakai riwayat
              asli saja setelah datanya cukup banyak.

Contoh:
  python train.py --source csv
  DATABASE_URL=postgresql://... python train.py --source postgres
"""
import argparse
import json
import os
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
COOC_NAME = "cooc"  # nama baris di tabel recommendation_artifacts


def prior_baskets() -> pd.DataFrame:
    """Pola awal: pesanan simulasi bengkel (data/prior_baskets.csv, dari Dataset/data/order_items.csv)."""
    return pd.read_csv(HERE / "data" / "prior_baskets.csv")


def baskets_from_postgres() -> pd.DataFrame:
    """Riwayat minat asli dari tabel product_events (klik detail, tombol Sewa/Beli) per sesi."""
    from db import fetch_event_baskets
    return fetch_event_baskets()


def cooc_rows(baskets: pd.DataFrame) -> dict:
    """Matriks co-occurrence (count), dinormalisasi per baris (dibagi nilai maksimum baris)."""
    b = baskets.drop_duplicates()
    X = pd.crosstab(b.basket, b.key).clip(upper=1)
    C = X.T.values @ X.values
    np.fill_diagonal(C, 0)
    keys = X.columns.tolist()
    rows = {}
    for i, a in enumerate(keys):
        m = C[i].max()
        if m == 0:
            continue
        rows[a] = {keys[j]: [round(float(C[i, j] / m), 5), int(C[i, j])] for j in np.nonzero(C[i])[0]}
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", choices=["csv", "postgres"], default=os.getenv("TRAIN_SOURCE", "csv"))
    ap.add_argument("--out", default=None,
                    help="'db' atau path file. Bawaan: db untuk --source postgres, artifacts/cooc.json untuk csv")
    a = ap.parse_args()
    out = a.out or ("db" if a.source == "postgres" else str(HERE / "artifacts" / "cooc.json"))

    use_prior = os.getenv("USE_PRIOR", "true").lower() == "true"
    parts = [prior_baskets()] if use_prior or a.source == "csv" else []
    n_real = 0
    if a.source == "postgres":
        real = baskets_from_postgres()
        n_real = int((real.drop_duplicates().groupby("basket").key.nunique() >= 2).sum()) if len(real) else 0
        parts.append(real)
        print(f"Riwayat asli: {n_real} sesi berisi >= 2 produk")
    baskets = pd.concat(parts, ignore_index=True)
    rows = json.loads(json.dumps(cooc_rows(baskets)))

    if out == "db":
        from db import fetch_artifact, save_artifact
        previous = fetch_artifact(COOC_NAME)
    else:
        path = Path(out)
        previous = json.loads(path.read_text()) if path.exists() else None
    if previous and previous.get("rows") == rows:
        print("Tidak ada perubahan data, hasil training tidak ditulis ulang.")
        return

    payload = {"trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "source": a.source,
               "n_baskets": int(baskets.basket.nunique()), "n_real_sessions": n_real,
               "use_prior": use_prior, "rows": rows}
    if out == "db":
        save_artifact(COOC_NAME, payload)
        target = "tabel recommendation_artifacts"
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(payload, separators=(",", ":")))
        target = str(path)
    print(f"{len(rows)} item dengan riwayat, {payload['n_baskets']} keranjang -> {target}")


if __name__ == "__main__":
    main()
