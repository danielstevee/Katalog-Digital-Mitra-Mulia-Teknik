"""
API rekomendasi produk — Katalog Digital CV. Mitra Mulia Teknik.

Rekomendasi dihitung dari katalog TERBARU setiap kali katalog berubah, sehingga produk
yang baru ditambahkan admin langsung mendapat rekomendasi tanpa training ulang.

Dua cara pakai:
1. Web memanggil POST /api/v1/ds/recommendations/sync setiap produk ditambah/diubah/dihapus.
   Layanan ini menulis ulang tabel product_recommendations, dan halaman produk tetap membaca
   tabel itu lewat endpoint TanStack (/api/v1/products/:id/recommendations).
2. Frontend memanggil langsung GET /api/v1/products/:id/recommendations di layanan ini.

Jalankan:
    uvicorn app:app --reload --port 8000
Dokumentasi interaktif: http://localhost:8000/docs
"""
import json
import os
from contextlib import asynccontextmanager
import threading
import time
from pathlib import Path

import pandas as pd
from fastapi import FastAPI, Header, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from catalog_rules import enrich_products, from_items_csv
from recommender import Recommender
from sync import product_recommendation_rows

HERE = Path(__file__).resolve().parent

# ---------------------------------------------------------------------------
# Pengaturan (environment variable). Semua punya nilai bawaan untuk mencoba di laptop.
# ---------------------------------------------------------------------------
CATALOG_SOURCE = os.getenv("CATALOG_SOURCE", "csv")                 # csv | postgres
ITEMS_CSV = Path(os.getenv("ITEMS_CSV", HERE / "data" / "items.csv"))
COOC_PATH = Path(os.getenv("COOC_PATH", HERE / "artifacts" / "cooc.json"))
CACHE_TTL = int(os.getenv("CACHE_TTL_SECONDS", "60"))               # seberapa sering katalog dicek ulang
# secret yang sama dengan web (header X-Admin-Secret), melindungi endpoint tulis
ADMIN_SECRET = os.getenv("ADMIN_SECRET") or os.getenv("FEEDBACK_ADMIN_SECRET", "")
SYNC_ON_STARTUP = os.getenv("SYNC_ON_STARTUP", "true").lower() == "true"
ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")]


@asynccontextmanager
async def lifespan(_app):
    _startup_sync()
    yield


app = FastAPI(lifespan=lifespan, title="MMT Recommendation API", version="1.0.0",
              description="Rekomendasi produk dan jasa terkait untuk halaman detail katalog.")
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["GET", "POST"], allow_headers=["*"])


def ok(message, data, status=200):
    return JSONResponse({"success": True, "message": message, "data": data}, status_code=status)


def fail(message, status, errors=None):
    return JSONResponse({"success": False, "message": message, "errors": errors}, status_code=status)


@app.exception_handler(RequestValidationError)
async def _validation(_: Request, exc: RequestValidationError):
    return fail("Parameter tidak valid", 422, [{"field": ".".join(map(str, e["loc"][1:])), "detail": e["msg"]} for e in exc.errors()])


# ---------------------------------------------------------------------------
# Katalog & model (di-cache, dibangun ulang otomatis bila katalog berubah)
# ---------------------------------------------------------------------------
_lock = threading.Lock()
_state = {"model": None, "signature": None, "checked_at": 0.0, "catalog_error": None, "cooc": None}


def load_cooc(previous: dict | None = None) -> dict:
    """Skor "sering dicari bersama": dari database (hasil training malam) bila ada,
    kalau belum ada / database tidak bisa dihubungi pakai file bawaan artifacts/cooc.json."""
    if CATALOG_SOURCE == "postgres":
        try:
            from db import fetch_artifact
            cooc = fetch_artifact("cooc")
            if cooc:
                return {**cooc, "stored_in": "database"}
        except Exception as e:
            print(f"[cooc] gagal membaca dari database: {e}")
            if previous:  # gangguan sesaat: tetap pakai skor terakhir yang berhasil dimuat
                return previous
    if COOC_PATH.exists():
        return {**json.loads(COOC_PATH.read_text()), "stored_in": "file"}
    return {"rows": {}, "stored_in": "kosong"}


def load_catalog() -> pd.DataFrame:
    base = from_items_csv(pd.read_csv(ITEMS_CSV))
    if CATALOG_SOURCE != "postgres":
        return base
    from db import fetch_products  # impor di sini agar mode csv tidak butuh driver database
    raw = fetch_products()
    if raw.empty:
        raise RuntimeError("Tabel products kosong")
    # produk dari database web, 6 jasa servis dari daftar bawaan
    return pd.concat([enrich_products(raw), base[base.item_type == "service"]], ignore_index=True)


def get_model() -> Recommender:
    now = time.time()
    with _lock:
        if _state["model"] is not None and now - _state["checked_at"] < CACHE_TTL:
            return _state["model"]
        try:
            catalog = load_catalog()
            _state["catalog_error"] = None
        except Exception as e:  # Supabase tidak bisa dihubungi: pakai katalog terakhir yang berhasil
            _state["catalog_error"] = str(e)
            _state["checked_at"] = now
            if _state["model"] is None:
                raise
            return _state["model"]
        # dibaca ulang tiap CACHE_TTL detik, jadi hasil training malam langsung terpakai tanpa restart
        _state["cooc"] = load_cooc(_state["cooc"])
        signature = (pd.util.hash_pandas_object(catalog, index=False).sum(),
                     _state["cooc"].get("trained_at"), _state["cooc"].get("stored_in"))
        if signature != _state["signature"]:
            _state["model"] = Recommender(catalog, _state["cooc"])
            _state["signature"] = signature
        _state["checked_at"] = now
        return _state["model"]


# ---------------------------------------------------------------------------
# Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/v1/products/{product_id}/recommendations", summary="Rekomendasi untuk halaman detail produk")
def product_recommendations(product_id: int, limit: int = Query(5, ge=1, le=10)):
    try:
        model = get_model()
    except Exception as e:
        return fail("Katalog produk tidak dapat dimuat", 503, str(e))
    key = f"product:{product_id}"
    if key not in model.idx:
        return fail("Produk tidak ditemukan", 404)
    return ok("Recommendations retrieved successfully", {
        "product_id": product_id,
        "new_product": model.idx[key] in model.cold,  # True = belum punya riwayat pesanan
        "recommendations": model.recommend(key, limit),
    })


def _authorized(secret: str) -> bool:
    return not ADMIN_SECRET or secret == ADMIN_SECRET


def _reload() -> Recommender:
    with _lock:
        _state.update(model=None, signature=None, checked_at=0.0, cooc=None)
    return get_model()


@app.post("/api/v1/ds/recommendations/sync", summary="Hitung ulang dan tulis tabel product_recommendations")
def sync_table(x_admin_secret: str = Header(default="")):
    if not _authorized(x_admin_secret):
        return fail("Autentikasi admin tidak valid.", 401)
    if CATALOG_SOURCE != "postgres":
        return fail("Sync tabel hanya tersedia dengan CATALOG_SOURCE=postgres", 400)
    from db import replace_recommendations
    try:
        model = _reload()
        written = replace_recommendations(product_recommendation_rows(model))
    except Exception as e:
        return fail("Gagal memperbarui rekomendasi", 500, str(e))
    return ok("Recommendations synced successfully", {
        "products": int((model.catalog.item_type == "product").sum()),
        "rows_written": written,
        "items_without_history": len(model.cold),
    })


@app.post("/api/v1/recommendations/refresh", summary="Muat ulang katalog dan skor (tanpa menulis tabel)")
def refresh(x_admin_secret: str = Header(default="")):
    if not _authorized(x_admin_secret):
        return fail("Autentikasi admin tidak valid.", 401)
    model = _reload()
    return ok("Model refreshed", {"items": len(model.keys), "items_without_history": len(model.cold)})


def _startup_sync():
    # menyusul perubahan katalog yang terlewat saat layanan sedang "tidur"
    if CATALOG_SOURCE == "postgres" and SYNC_ON_STARTUP:
        try:
            from db import replace_recommendations
            replace_recommendations(product_recommendation_rows(get_model()))
        except Exception as e:
            print(f"[startup] sync rekomendasi gagal: {e}")


@app.get("/api/v1/health", summary="Cek status layanan")
def health():
    try:
        model = get_model()
        cooc = _state["cooc"] or {}
        return ok("OK", {"catalog_source": CATALOG_SOURCE, "items": len(model.keys),
                         "items_without_history": len(model.cold), "cooc_trained_at": cooc.get("trained_at"),
                         "cooc_stored_in": cooc.get("stored_in"),
                         "catalog_warning": _state["catalog_error"]})
    except Exception as e:
        return fail("Layanan belum siap", 503, str(e))
