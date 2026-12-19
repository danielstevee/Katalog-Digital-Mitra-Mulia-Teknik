"""Catalog refresh and asynchronous OpenSearch indexing."""

import logging
import os
import hmac
from typing import Any

import httpx
from fastapi import HTTPException, Request
from google.genai import types

from .catalog import (
    normalize_catalog_row,
    read_bundled_catalog,
)
from .clients import get_gemini_client, get_opensearch_client
from .config import INDEX_NAME

logger = logging.getLogger("mmt.ai.reindex")


def catalog_endpoint(base_url: str) -> str:
    base = base_url.rstrip("/")
    if base.endswith("/api/v1/products"):
        return base
    if base.endswith("/api/v1"):
        return f"{base}/products"
    return f"{base}/api/v1/products"


async def fetch_latest_catalog() -> list[dict[str, Any]]:
    catalog_url = os.getenv("CATALOG_API_URL", "").strip()
    if catalog_url:
        try:
            async with httpx.AsyncClient(timeout=5) as client:
                response = await client.get(catalog_endpoint(catalog_url))
                response.raise_for_status()
                payload = response.json()
            rows = payload.get("data", payload) if isinstance(payload, dict) else payload
            if isinstance(rows, list):
                return [
                    normalize_catalog_row(row)
                    for row in rows
                    if isinstance(row, dict)
                ]
            logger.warning("Catalog API response did not contain a product array")
        except Exception:
            logger.exception("Could not fetch live catalog; using bundled catalog")
    return [normalize_catalog_row(row) for row in read_bundled_catalog()]


def index_catalog_products(products: list[dict[str, Any]]) -> None:
    """Embed and bulk-upsert a catalog snapshot after the reindex response."""
    os_client = get_opensearch_client()
    gemini = get_gemini_client()
    if os_client is None or gemini is None:
        logger.warning(
            "Skipping OpenSearch indexing: OpenSearch or Gemini is not configured"
        )
        return
    from opensearchpy import helpers

    actions = []
    for product in products:
        embedding = gemini.models.embed_content(
            model="gemini-embedding-001",
            contents=product.get("search_text", ""),
            config=types.EmbedContentConfig(output_dimensionality=768),
        ).embeddings[0].values
        actions.append(
            {
                "_op_type": "index",
                "_index": INDEX_NAME,
                "_id": product.get("product_id")
                or product.get("db_id")
                or product["nama"],
                "_source": {**product, "embedding": embedding},
            }
        )
    if actions:
        helpers.bulk(os_client, actions, request_timeout=30)
        os_client.indices.refresh(index=INDEX_NAME)
    logger.info("Indexed %d catalog products", len(actions))


def require_admin_secret(request: Request) -> None:
    expected = os.getenv("FEEDBACK_ADMIN_SECRET", "")
    if not expected:
        raise HTTPException(
            status_code=503,
            detail="FEEDBACK_ADMIN_SECRET belum dikonfigurasi.",
        )
    supplied = request.headers.get("X-Admin-Secret", "")
    if not hmac.compare_digest(supplied, expected):
        raise HTTPException(status_code=401, detail="Autentikasi admin tidak valid.")
