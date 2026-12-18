"""Tulis ulang tabel product_recommendations dari model terbaru (dipakai endpoint sync dan CLI)."""
import numpy as np

TOP_N = 10  # tabel menerima rank 1-10


def product_recommendation_rows(model, top_n: int = TOP_N) -> list[dict]:
    """Hanya rekomendasi bertipe produk (sesuai kontrak tabel); jasa dilewati, rank diurut ulang."""
    is_product = (model.catalog.item_type == "product").to_numpy()
    rows = []
    for a in np.where(is_product)[0]:
        s = model.S[a].copy()
        s[a] = -np.inf
        s[~is_product] = -np.inf
        rank = 0
        for b in np.argsort(-s, kind="stable"):
            if not np.isfinite(s[b]) or rank == top_n:
                break
            rank += 1
            rows.append({"product_id": int(model.catalog.id.iat[a]),
                         "recommended_product_id": int(model.catalog.id.iat[b]),
                         "rank": rank, "score": float(min(max(s[b], 0.0), 1.0)),
                         "reason": model._reason(a, b)})
    return rows
