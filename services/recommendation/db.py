"""Akses database web (Postgres/Supabase) lewat DATABASE_URL yang sama dengan TanStack Start."""
import json
import os
from functools import lru_cache

import pandas as pd
from sqlalchemy import create_engine, text


def _url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        raise RuntimeError("DATABASE_URL belum diisi")
    for prefix in ("postgresql://", "postgres://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


@lru_cache(maxsize=1)
def engine():
    return create_engine(_url(), pool_pre_ping=True, pool_size=2, max_overflow=2)


def fetch_products() -> pd.DataFrame:
    """Kolom: id, name, category, description (sesuai src/db/schema.ts)."""
    with engine().connect() as conn:
        return pd.read_sql(text("select id, name, category, description from products order by id"), conn)


def replace_recommendations(rows: list[dict]) -> int:
    """Ganti isi tabel product_recommendations dalam satu transaksi."""
    with engine().begin() as conn:
        conn.execute(text("delete from product_recommendations"))
        if rows:
            conn.execute(text(
                "insert into product_recommendations (product_id, recommended_product_id, rank, score, reason) "
                "values (:product_id, :recommended_product_id, :rank, :score, :reason)"), rows)
    return len(rows)


def fetch_event_baskets(event_types=("click", "rent", "buy")) -> pd.DataFrame:
    """Riwayat minat dari tabel product_events (bila sudah diaktifkan): satu sesi = satu keranjang."""
    with engine().connect() as conn:
        exists = conn.execute(text("select to_regclass('public.product_events')")).scalar()
        if not exists:
            return pd.DataFrame(columns=["basket", "key"])
        df = pd.read_sql(text(
            "select session_id, product_id from product_events "
            "where session_id is not null and event_type::text = any(:types)"), conn,
            params={"types": list(event_types)})
    return pd.DataFrame({"basket": df.session_id.astype(str), "key": "product:" + df.product_id.astype(str)})


ARTIFACT_TABLE = "recommendation_artifacts"


def fetch_artifact(name: str) -> dict | None:
    """Hasil training terakhir dari tabel recommendation_artifacts (None bila belum ada)."""
    with engine().connect() as conn:
        if not conn.execute(text(f"select to_regclass('public.{ARTIFACT_TABLE}')")).scalar():
            return None
        payload = conn.execute(text(f"select payload from {ARTIFACT_TABLE} where name = :n"), {"n": name}).scalar()
    if payload is None:
        return None
    return payload if isinstance(payload, dict) else json.loads(payload)


def save_artifact(name: str, payload: dict) -> None:
    """Simpan (atau timpa) hasil training ke tabel recommendation_artifacts."""
    with engine().begin() as conn:
        conn.execute(text(
            f"insert into {ARTIFACT_TABLE} (name, payload, updated_at) values (:n, cast(:p as jsonb), now()) "
            "on conflict (name) do update set payload = excluded.payload, updated_at = now()"),
            {"n": name, "p": json.dumps(payload, separators=(",", ":"))})
