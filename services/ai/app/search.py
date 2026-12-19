"""Local keyword search and OpenSearch hybrid retrieval."""

import logging
import re
from typing import Any

from google.genai import types

from .catalog import get_products, with_db_id
from .clients import get_gemini_client, get_opensearch_client
from .config import INDEX_NAME
from .text import normalize

logger = logging.getLogger("mmt.ai.search")

QUERY_STOPWORDS = {
    "ada", "apa", "apakah", "buat", "bisa", "cari", "dong", "gak", "ga",
    "jual", "kah", "ke", "mau", "merek", "merk", "mesin", "nya", "oleh",
    "pakai", "punya", "saya", "untuk", "yang", "di", "dan", "atau",
    "berapa", "negosiasi", "banget", "faktur", "pajak",
}
GENERIC_PRODUCT_TERMS = {
    "kompresor", "compressor", "sparepart", "part", "suku", "cadang",
    "produk", "filter", "oli", "oil", "air", "udara", "unit", "mesin",
}
NON_BRAND_WORDS = GENERIC_PRODUCT_TERMS | {
    "ada", "air", "auto", "buat", "controller", "element", "filter", "oli",
    "oil", "pre", "pressure", "screw", "separator", "sparepart", "thermostat",
    "valve", "udara", "untuk", "yang",
}
OUT_OF_CATALOG_BRANDS = {"krisbow", "lakoni"}

PART_TYPE_PATTERNS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("Oil Filter", ("oil filter", "filter oli")),
    ("Air Filter", ("air filter", "filter udara")),
    ("Separator", ("separator",)),
    ("Mechanical Seal", ("mechanical seal", "mech seal")),
    ("Controller Kompresor", ("controller", "controller kompresor")),
    ("Thermostat Kompresor", ("thermostat",)),
    ("Pressure Sensor", ("pressure sensor",)),
    ("Pressure Switch", ("pressure switch",)),
    ("Auto Drain", ("auto drain",)),
    ("Oli / Coolant Kompresor", ("oli", "oil", "coolant", "pelumas")),
)
RELATED_PART_TYPES = {
    "Oil Filter": {"Air Filter", "Oli / Coolant Kompresor"},
    "Air Filter": {"Oil Filter", "Oli / Coolant Kompresor"},
    "Oli / Coolant Kompresor": {"Oil Filter", "Air Filter", "Separator"},
    "Separator": {"Oli / Coolant Kompresor", "Oil Filter"},
}


def detect_requested_part_type(query: str) -> str | None:
    """Return the specific component type explicitly requested by the user."""
    normalized = f" {normalize(query)} "
    for part_type, patterns in PART_TYPE_PATTERNS:
        if any(f" {normalize(pattern)} " in normalized for pattern in patterns):
            return part_type
    return None


def _product_part_type(product: dict[str, Any]) -> str | None:
    declared_type = str(product.get("part_type") or "").strip()
    if declared_type:
        return detect_requested_part_type(declared_type)
    return detect_requested_part_type(str(product.get("nama") or ""))


def _product_brand_matches(product: dict[str, Any], requested_brands: list[str]) -> bool:
    brand = normalize(str(product.get("brand") or ""))
    return any(brand == requested or requested in brand for requested in requested_brands)


def _explicit_brand_mentions(query: str, products: list[dict[str, Any]]) -> list[str]:
    normalized_query = normalize(query)
    known_brands = {
        normalize(str(product.get("brand", "")))
        for product in get_products()
        if product.get("brand")
        and normalize(str(product.get("brand", "")))
        not in {"umum multi brand", "umum multi brand multi brand"}
    }
    known_first_words = {brand.split()[0] for brand in known_brands if brand}
    candidates = re.findall(
        r"\b(?:merek|merk|brand)\s+([a-z0-9][a-z0-9-]*)", normalized_query
    )
    machine_candidates = re.findall(
        r"\b(?:kompresor|compressor)\s+([A-Za-z][A-Za-z0-9-]*)", query
    )
    candidates.extend(
        candidate.lower()
        for candidate in machine_candidates
        if candidate[0].isupper() or candidate.lower() in OUT_OF_CATALOG_BRANDS
    )
    matches = []
    product_text = " ".join(
        normalize(
            " ".join(
                str(product.get(key, ""))
                for key in ("nama", "brand", "part_type")
            )
        )
        for product in products
    )
    for candidate in candidates:
        if candidate in NON_BRAND_WORDS or candidate in known_first_words:
            continue
        if candidate not in product_text.split():
            matches.append(candidate)
    return list(dict.fromkeys(matches))


def _mentioned_catalog_brands(query: str) -> list[str]:
    normalized_query = f" {normalize(query)} "
    known_brands = {
        normalize(str(product.get("brand", "")))
        for product in get_products()
        if product.get("brand")
        and normalize(str(product.get("brand", "")))
        not in {"umum multi brand", "umum"}
    }
    return [
        brand
        for brand in sorted(known_brands, key=len, reverse=True)
        if f" {brand} " in normalized_query
    ]


def build_retrieval_context(
    query: str, results: list[dict[str, Any]]
) -> dict[str, Any] | None:
    """Describe exact component/brand resolution and same-brand alternatives."""
    requested_part_type = detect_requested_part_type(query)
    requested_brands = _mentioned_catalog_brands(query)
    if not requested_part_type and not requested_brands:
        return None

    relevant = filter_relevant_products(query, results, _skip_part_gate=True)
    exact_results = [
        product for product in relevant
        if (not requested_part_type or _product_part_type(product) == requested_part_type)
        and (not requested_brands or _product_brand_matches(product, requested_brands))
    ]
    requires_both = bool(requested_part_type and requested_brands)
    exact_match = bool(exact_results) if requires_both else None
    alternatives: list[dict[str, Any]] = []
    if requires_both and not exact_match:
        for product in get_products():
            if not _product_brand_matches(product, requested_brands):
                continue
            product_type = _product_part_type(product) or str(product.get("part_type") or "").strip()
            if product_type == requested_part_type:
                continue
            if product_type not in RELATED_PART_TYPES.get(requested_part_type, set()):
                continue
            alternatives.append({
                "nama": product.get("nama"),
                "brand": product.get("brand"),
                "part_type": product_type,
                "price": product.get("price"),
                "deskripsi": product.get("deskripsi"),
            })
            if len(alternatives) == 3:
                break
    return {
        "exact_match": exact_match,
        "requested_part_type": requested_part_type,
        "requested_brand": requested_brands[0].title() if requested_brands else None,
        "related_alternatives": alternatives,
    }


def filter_relevant_products(
    query: str,
    results: list[dict[str, Any]],
    *,
    _skip_part_gate: bool = False,
) -> list[dict[str, Any]]:
    """Drop weak retrievals and unrelated products for explicitly named brands."""
    candidates = []
    for product in results:
        if product.get("source") == "opensearch":
            try:
                if float(product.get("score", 0)) < 2.0:
                    continue
            except (TypeError, ValueError):
                continue
        searchable = normalize(
            " ".join(
                str(product.get(key, ""))
                for key in ("nama", "brand", "part_type", "deskripsi", "search_text")
            )
        )
        query_terms = {
            token
            for token in normalize(query).split()
            if token not in QUERY_STOPWORDS and token not in GENERIC_PRODUCT_TERMS
            and len(token) > 1
        }
        if query_terms and not any(term in searchable.split() for term in query_terms):
            continue
        candidates.append(product)

    mentioned_brands = _mentioned_catalog_brands(query)
    if mentioned_brands:
        candidates = [
            product
            for product in candidates
            if any(
                brand in normalize(
                    " ".join(
                        str(product.get(key, ""))
                        for key in ("nama", "brand", "part_type")
                    )
                )
                for brand in mentioned_brands
            )
        ]

    unknown_brands = _explicit_brand_mentions(query, candidates)
    if unknown_brands:
        candidates = [
            product
            for product in candidates
            if any(
                brand in normalize(
                    " ".join(
                        str(product.get(key, ""))
                        for key in ("nama", "brand", "part_type")
                    )
                ).split()
                for brand in unknown_brands
            )
        ]

    if not _skip_part_gate:
        requested_part_type = detect_requested_part_type(query)
        requested_brands = _mentioned_catalog_brands(query)
        if requested_part_type:
            candidates = [
                product for product in candidates
                if _product_part_type(product) == requested_part_type
            ]
        if requested_part_type and requested_brands:
            candidates = [
                product for product in candidates
                if _product_brand_matches(product, requested_brands)
            ]
    return candidates


def local_search(query: str, top_k: int) -> list[dict[str, Any]]:
    terms = set(normalize(query).split())
    scored = []
    for product in get_products():
        content = normalize(
            " ".join(
                str(product.get(key, ""))
                for key in ("nama", "brand", "part_type", "deskripsi", "search_text")
            )
        )
        score = sum(1 for term in terms if term and term in content)
        if score:
            scored.append((score, product))
    scored.sort(key=lambda item: item[0], reverse=True)
    return [
        with_db_id({**item, "score": float(score), "source": "local"})
        for score, item in scored[:top_k]
    ]


def hybrid_search(query: str, top_k: int = 5) -> list[dict[str, Any]]:
    try:
        os_client = get_opensearch_client()
        gemini_client = get_gemini_client()
        if os_client is None or gemini_client is None:
            return local_search(query, top_k)
        embedding = gemini_client.models.embed_content(
            model="gemini-embedding-001",
            contents=query,
            config=types.EmbedContentConfig(output_dimensionality=768),
        ).embeddings[0].values
        body = {
            "size": top_k,
            "query": {
                "bool": {
                    "should": [
                        {
                            "multi_match": {
                                "query": query,
                                "fields": [
                                    "nama^3",
                                    "brand^2",
                                    "part_type^2",
                                    "deskripsi",
                                    "search_text",
                                ],
                                "fuzziness": "AUTO",
                            }
                        },
                        {"knn": {"embedding": {"vector": embedding, "k": top_k}}},
                    ],
                    "minimum_should_match": 1,
                }
            },
            "_source": [
                "product_id",
                "db_id",
                "nama",
                "kategori_asli",
                "brand",
                "part_type",
                "deskripsi",
                "needs_confirmation",
                "price",
            ],
        }
        hits = os_client.search(index=INDEX_NAME, body=body)["hits"]["hits"]
        return [
            with_db_id(
                dict(
                    hit["_source"],
                    score=float(hit.get("_score", 0)),
                    source="opensearch",
                )
            )
            for hit in hits
        ]
    except Exception:
        logger.exception("Hybrid search failed; using local catalog fallback")
        return local_search(query, top_k)
