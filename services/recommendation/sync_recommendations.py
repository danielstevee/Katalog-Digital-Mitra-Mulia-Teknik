"""
CLI: hitung ulang rekomendasi dari katalog di database lalu tulis ke tabel product_recommendations.

    DATABASE_URL=postgresql://... python sync_recommendations.py

Dipakai oleh GitHub Actions (tiap malam) dan bisa dijalankan manual.
"""
import json
import os
from pathlib import Path

os.environ.setdefault("CATALOG_SOURCE", "postgres")

from app import load_catalog, COOC_PATH  # noqa: E402
from db import replace_recommendations  # noqa: E402
from recommender import Recommender  # noqa: E402
from sync import product_recommendation_rows  # noqa: E402

if __name__ == "__main__":
    cooc = json.loads(Path(COOC_PATH).read_text()) if Path(COOC_PATH).exists() else {"rows": {}}
    model = Recommender(load_catalog(), cooc)
    n = replace_recommendations(product_recommendation_rows(model))
    products = int((model.catalog.item_type == "product").sum())
    print(f"{n} baris rekomendasi ditulis untuk {products} produk ({len(model.cold)} item tanpa riwayat pesanan)")
