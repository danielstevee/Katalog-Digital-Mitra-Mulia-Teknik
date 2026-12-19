"""Cached external service clients."""

import os
from functools import lru_cache
from urllib.parse import urlparse


@lru_cache(maxsize=1)
def get_opensearch_client():
    url = os.getenv("OPENSEARCH_URL", "").strip()
    if not url:
        return None
    from opensearchpy import OpenSearch

    is_tls = urlparse(url).scheme == "https"
    return OpenSearch(
        hosts=[url],
        use_ssl=is_tls,
        verify_certs=is_tls,
        timeout=8,
        max_retries=0,
    )


@lru_cache(maxsize=1)
def get_gemini_client():
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key:
        return None
    from google import genai

    return genai.Client(api_key=key)
