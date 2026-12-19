"""Catalog cache, seed ID mapping, and product field normalization."""

import json
import re
from pathlib import Path
from typing import Any

from .config import CATALOG_PATH, MODEL_BUNDLE, SEED_PRODUCTS_PATH
from .text import normalize


def read_bundled_catalog(path: Path = CATALOG_PATH) -> list[dict[str, Any]]:
    try:
        catalog = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(catalog, list):
            return []
        return [enrich_product(row) for row in catalog if isinstance(row, dict)]
    except (OSError, json.JSONDecodeError):
        return []


def load_seed_products(path: Path = SEED_PRODUCTS_PATH) -> dict[str, dict[str, int | None]]:
    try:
        rows = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    if not isinstance(rows, list):
        return {}
    result: dict[str, dict[str, int | None]] = {}
    for row in rows:
        name = normalize(str(row.get("name", "")))
        row_id = row.get("id")
        if not name or not str(row_id or "").isdigit():
            continue
        raw_price = row.get("price")
        price = int(raw_price) if isinstance(raw_price, (int, float)) and not isinstance(raw_price, bool) else None
        result[name] = {"db_id": int(row_id), "price": price}
    return result


SEED_PRODUCT_BY_NAME = load_seed_products()
SEED_ID_BY_NAME = {
    name: row["db_id"] for name, row in SEED_PRODUCT_BY_NAME.items()
    if row["db_id"] is not None
}


def normalize_price(value: Any) -> int | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, int):
        return value if value >= 0 else None
    if isinstance(value, float):
        return int(value) if value >= 0 and value.is_integer() else None
    if isinstance(value, str):
        digits = re.sub(r"[^0-9]", "", value)
        return int(digits) if digits else None
    return None


def enrich_product(row: dict[str, Any]) -> dict[str, Any]:
    product = dict(row)
    name = normalize(str(product.get("nama", product.get("name", ""))))
    seeded = SEED_PRODUCT_BY_NAME.get(name, {})
    product_id = str(product.get("product_id", ""))
    fallback_id = re.search(r"(\d+)$", product_id)
    db_id = product.get("db_id", product.get("id", seeded.get("db_id")))
    if not (isinstance(db_id, int) and db_id > 0):
        db_id = int(fallback_id.group(1)) if fallback_id else None
    product["db_id"] = db_id
    product["price"] = normalize_price(product.get("price"))
    if product["price"] is None:
        product["price"] = normalize_price(seeded.get("price"))
    return product


PRODUCTS: list[dict[str, Any]] = read_bundled_catalog()


def get_products() -> list[dict[str, Any]]:
    return PRODUCTS


def replace_products(products: list[dict[str, Any]]) -> None:
    PRODUCTS.clear()
    PRODUCTS.extend(enrich_product(product) for product in products)


def db_id_for_product(product: dict[str, Any]) -> int | None:
    explicit = product.get("db_id", product.get("id"))
    if isinstance(explicit, int) and explicit > 0:
        return explicit
    name = normalize(str(product.get("nama", product.get("name", ""))))
    if name in SEED_ID_BY_NAME:
        return SEED_ID_BY_NAME[name]
    match = re.search(r"(\d+)$", str(product.get("product_id", "")))
    return int(match.group(1)) if match else None


def with_db_id(product: dict[str, Any]) -> dict[str, Any]:
    result = enrich_product(product)
    result["db_id"] = db_id_for_product(result)
    return result


def _extract_brand(name: str, category: str, description: str) -> str:
    source = f"{name} {category} {description}".lower()
    for product in PRODUCTS:
        brand = str(product.get("brand", "")).strip()
        if (
            brand
            and brand.lower() not in {"umum / multi-brand", "umum", "multi-brand"}
            and brand.lower() in source
        ):
            return brand
    return "Umum / Multi-Brand"


def _derive_part_type(name: str, category: str, description: str) -> str:
    source = f"{name} {category} {description}".lower()
    for product in PRODUCTS:
        part_type = str(product.get("part_type", "")).strip()
        if part_type and part_type.lower() in source:
            return part_type
    rules = (
        ("mechanical seal", "Mechanical Seal"),
        ("thermostat", "Thermostat Kompresor"),
        ("separator", "Element Separator"),
        ("auto drain", "Auto Drain Valve"),
        ("controller", "Controller Kompresor"),
        ("pressure sensor", "Pressure Sensor"),
        ("pressure switch", "Pressure Switch"),
        ("oil filter", "Oil Filter"),
        ("air filter", "Air Filter"),
        ("filter", "Sparepart Filter"),
        ("oli", "Oli / Coolant Kompresor"),
    )
    for pattern, part_type in rules:
        if pattern in source:
            return part_type
    return category or "Unit / Seri Kompresor"


def normalize_catalog_row(row: dict[str, Any]) -> dict[str, Any]:
    name = str(row.get("name", row.get("nama", ""))).strip()
    category = str(row.get("category", row.get("kategori_asli", ""))).strip()
    description = str(row.get("description", row.get("deskripsi", ""))).strip()
    brand = str(row.get("brand") or _extract_brand(name, category, description))
    part_type = str(
        row.get("part_type") or _derive_part_type(name, category, description)
    )
    db_id_raw = row.get("id", row.get("db_id"))
    db_id = int(db_id_raw) if str(db_id_raw or "").isdigit() else None
    seed_row = SEED_PRODUCT_BY_NAME.get(normalize(name), {})
    if db_id is None:
        db_id = seed_row.get("db_id")
    source_product_id = str(row.get("product_id") or "")
    product_id = source_product_id or (f"MMT-{db_id:03d}" if db_id else "")
    if not db_id:
        parsed = re.search(r"(\d+)$", product_id)
        db_id = int(parsed.group(1)) if parsed else None
    needs_confirmation = row.get("needs_confirmation")
    if needs_confirmation is None:
        needs_confirmation = True
    price = normalize_price(row.get("price"))
    if price is None:
        price = normalize_price(seed_row.get("price"))
    search_text = " | ".join(
        part for part in (name, part_type, brand, category, description) if part
    )
    return {
        "product_id": product_id,
        "db_id": db_id,
        "nama": name,
        "kategori_asli": category,
        "brand": brand,
        "part_type": part_type,
        "deskripsi": description,
        "needs_confirmation": bool(needs_confirmation),
        "price": price,
        "search_text": search_text,
    }
