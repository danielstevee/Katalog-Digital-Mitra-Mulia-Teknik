"""Uvicorn entry point and compatibility exports for the AI service."""

from . import guardrails, rate_limit
from .api import (
    app,
    chat,
    health,
    http_error_handler,
    reindex_catalog,
    search,
    semantic_search,
    versioned_chat_image,
    unexpected_error_handler,
    validation_error_handler,
    versioned_chat,
    versioned_health,
)
from .catalog import (
    PRODUCTS,
    SEED_ID_BY_NAME,
    db_id_for_product,
    normalize_catalog_row,
    read_bundled_catalog,
    replace_products,
    with_db_id,
)
from .chat import (
    ESCALATION_REPLY,
    GREETING_REPLY,
    OFF_TOPIC_REPLY,
    ORDER_REPLY,
    SERVICE_REPLY,
    SYSTEM_INSTRUCTION,
    build_whatsapp_url,
    generate_reply,
    handle_chat,
    has_catalog_reference,
    sanitize_reply,
)
from .clients import get_gemini_client, get_opensearch_client
from .config import (
    BASE_DIR,
    CATALOG_PATH,
    INDEX_NAME,
    MODEL,
    MODEL_BUNDLE,
    MODEL_NAME,
    MODEL_PATH,
    REPO_DIR,
    SEED_PRODUCTS_PATH,
)
from .guardrails import (
    BASE_DOMAIN_TERMS,
    FOLLOW_UP_RE,
    GREETING_PHRASES,
    HEAVY_COMPLAINT_TERMS,
    NON_BUSINESS_TERMS,
    build_domain_terms,
    build_search_query,
    is_greeting,
    is_in_domain,
    is_prompt_injection,
    refresh_domain_terms,
)
from .intents import INTENTS, predict_intent
from .multipart_memory import MAX_CHAT_IMAGE_BYTES
from .rate_limit import CHAT_LIMIT, CHAT_WINDOW_SECONDS, enforce_chat_rate_limit
from .reindex import (
    catalog_endpoint,
    fetch_latest_catalog,
    index_catalog_products,
    require_admin_secret,
)
from .schemas import ChatRequest, ChatTurn, SearchRequest
from .search import (
    build_retrieval_context,
    detect_requested_part_type,
    filter_relevant_products,
    hybrid_search,
    local_search,
)
from .text import normalize
from .vision import (
    analyze_chat_image,
    read_validated_image,
    sanitize_reply as sanitize_image_reply,
)

# Preserve the original entry module's helper names for existing scripts.
_read_catalog = read_bundled_catalog
_local_search = local_search
_catalog_endpoint = catalog_endpoint


def _load_seed_ids() -> dict[str, int]:
    return dict(SEED_ID_BY_NAME)


def __getattr__(name: str):
    """Expose mutable state through the old import path when needed."""
    if name == "DOMAIN_TERMS":
        return guardrails.DOMAIN_TERMS
    if name == "_chat_requests":
        return rate_limit.chat_requests
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
