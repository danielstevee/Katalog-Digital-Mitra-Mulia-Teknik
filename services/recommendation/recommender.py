"""
Model rekomendasi hybrid (sama dengan 02_rekomendasi.ipynb):

    skor = alpha * cooc_ternormalisasi + (1 - alpha) * kemiripan_konten
    + backoff subkategori untuk item tanpa riwayat pesanan
    + aturan merek (part merek berbeda tidak direkomendasikan)

Kemiripan konten dihitung dari katalog terbaru setiap kali katalog berubah,
sehingga produk baru langsung mendapat rekomendasi.
"""
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ALPHA = 0.9
LAMBDA = 0.0


def content_text(df: pd.DataFrame) -> pd.Series:
    return (df.nama + " " + df.nama + " " + df.subkategori + " " + df.subkategori + " "
            + df.kelompok + " " + df.kategori_layanan + " "
            + df.merek_kompatibel.str.replace(r"[()>=]", " ", regex=True) + " "
            + df.deskripsi.fillna("")).str.lower()


class Recommender:
    def __init__(self, catalog: pd.DataFrame, cooc: dict, alpha: float = ALPHA, lam: float = LAMBDA):
        self.catalog = catalog.reset_index(drop=True)
        self.keys = self.catalog.key.tolist()
        self.idx = {k: i for i, k in enumerate(self.keys)}
        n = len(self.keys)

        tfidf = TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)
        content = cosine_similarity(tfidf.fit_transform(content_text(self.catalog))).astype(np.float32)
        np.fill_diagonal(content, 0)

        # skor co-occurrence dari hasil training (train.py); item yang belum ada = 0
        norm = np.zeros((n, n), dtype=np.float32)
        self.count = np.zeros((n, n), dtype=np.int32)
        for a, row in cooc.get("rows", {}).items():
            ia = self.idx.get(a)
            if ia is None:
                continue
            for b, (score, cnt) in row.items():
                ib = self.idx.get(b)
                if ib is not None:
                    norm[ia, ib] = score
                    self.count[ia, ib] = cnt

        # backoff: item tanpa riwayat meminjam rata-rata item sejenis
        subcat = self.catalog.subkategori.to_numpy(dtype=object)
        empty = norm.max(axis=1) == 0
        self.cold = set(np.where(empty)[0])
        for a in np.where(empty)[0]:
            donors = np.where((subcat == subcat[a]) & ~empty)[0]
            if len(donors):
                row = norm[donors].mean(axis=0)
                row[a] = 0
                norm[a] = row / row.max() if row.max() > 0 else row

        S = alpha * norm + (1 - alpha) * content
        brand = self.catalog.merek_kompatibel.where(~self.catalog.merek_kompatibel.str.startswith("UMUM"), None).to_numpy(dtype=object)
        specific = pd.notna(brand)
        conflict = specific[:, None] & specific[None, :] & (brand[:, None] != brand[None, :])
        self.S = np.where(conflict, lam * S, S)
        self.brand, self.specific, self.subcat = brand, specific, subcat

    def _reason(self, a: int, b: int) -> str:
        if self.count[a, b] >= 2:
            return "Sering dicari bersama"
        if self.catalog.item_type.iat[b] == "service":
            return "Layanan terkait"
        if self.specific[a] and self.brand[a] == self.brand[b]:
            return "Merek kompatibel sama"
        if self.subcat[a] == self.subcat[b]:
            return "Produk serupa"
        return "Produk terkait"

    def recommend(self, key: str, limit: int = 5) -> list[dict]:
        a = self.idx[key]
        s = self.S[a].copy()
        s[a] = -np.inf
        out = []
        for rank, b in enumerate(np.argsort(-s, kind="stable")[:limit], start=1):
            r = self.catalog.iloc[b]
            out.append({"rank": rank, "item_type": r.item_type, "id": int(r.id), "name": r.nama,
                        "category": r.kategori_layanan, "score": round(float(s[b]), 4), "reason": self._reason(a, b)})
        return out
