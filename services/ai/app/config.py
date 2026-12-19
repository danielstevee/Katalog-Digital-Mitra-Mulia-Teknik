"""Paths, environment loading, and model configuration."""

import os
from pathlib import Path
from typing import Any

import joblib
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]
REPO_DIR = BASE_DIR.parent.parent
load_dotenv(BASE_DIR / ".env")

INDEX_NAME = "mmt_products"
MODEL_PATH = BASE_DIR / "models" / "intent_classifier.joblib"
CATALOG_PATH = BASE_DIR / "data" / "catalog" / "mmt_products_clean.json"
SEED_PRODUCTS_PATH = REPO_DIR / "data" / "seed" / "products.json"

MODEL_BUNDLE: dict[str, Any] | Any | None = (
    joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None
)
MODEL_NAME = (
    MODEL_BUNDLE.get("model_name", "unavailable")
    if isinstance(MODEL_BUNDLE, dict)
    else "unavailable"
)
MODEL = (
    MODEL_BUNDLE.get("pipeline")
    if isinstance(MODEL_BUNDLE, dict)
    else MODEL_BUNDLE
)

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:5173"
    ).split(",")
    if origin.strip()
]
