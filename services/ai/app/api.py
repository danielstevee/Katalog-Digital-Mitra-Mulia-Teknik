"""FastAPI application, exception handling, and HTTP route definitions."""

import logging
import os

from fastapi import BackgroundTasks, FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import catalog, guardrails, reindex
from .chat import handle_chat
from .config import CORS_ORIGINS, MODEL_NAME
from .multipart_memory import ChatImageMemoryLimitMiddleware
from .rate_limit import enforce_chat_rate_limit
from .schemas import ChatRequest, SearchRequest
from .search import hybrid_search
from .vision import analyze_chat_image

logger = logging.getLogger("mmt.ai")

app = FastAPI(title="MMT AI Catalog & Web Chat", version="2.0.0")
app.add_middleware(ChatImageMemoryLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Admin-Secret"],
)


@app.exception_handler(HTTPException)
async def http_error_handler(request: Request, exc: HTTPException):
    if isinstance(exc.detail, dict):
        message = str(exc.detail.get("message", "Request failed"))
        errors = exc.detail.get("errors")
    else:
        message = str(exc.detail)
        errors = None
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "message": message, "errors": errors},
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "message": "Request validation failed",
            "errors": exc.errors(),
        },
    )


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception):
    logger.exception("Unhandled request error", exc_info=exc)
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "Internal server error", "errors": None},
    )


@app.get("/health", include_in_schema=False)
def health():
    return {
        "status": "ok",
        "model_name": MODEL_NAME,
        "catalog_products": len(catalog.get_products()),
        "opensearch_configured": bool(os.getenv("OPENSEARCH_URL")),
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY")),
    }


@app.get("/api/v1/health")
def versioned_health():
    return {"success": True, "message": "AI service is healthy", "data": health()}


@app.post("/api/search", include_in_schema=False)
def search(payload: SearchRequest):
    return {
        "query": payload.query,
        "results": hybrid_search(payload.query, payload.top_k),
    }


@app.post("/api/chat", include_in_schema=False)
def chat(payload: ChatRequest):
    return handle_chat(payload.message, payload.history)


@app.get("/api/v1/ai/search/semantic")
def semantic_search(
    q: str = Query(min_length=1, max_length=1000),
    limit: int = Query(default=10, ge=1, le=20),
):
    products = hybrid_search(q, limit)
    results = [
        {
            "db_id": catalog.db_id_for_product(product),
            "product_id": product.get("product_id"),
            "price": product.get("price"),
            "name": product.get("nama"),
            "similarity_score": product.get("score", 0),
            "brand": product.get("brand"),
            "part_type": product.get("part_type"),
            "needs_confirmation": product.get("needs_confirmation", False),
        }
        for product in products
    ]
    return {
        "success": True,
        "message": "Semantic search completed",
        "data": {"results": results},
    }


@app.post("/api/v1/ai/chat")
def versioned_chat(payload: ChatRequest, request: Request):
    enforce_chat_rate_limit(request)
    return {
        "success": True,
        "message": "Chat response generated",
        "data": handle_chat(payload.message, payload.history),
    }


@app.post("/api/v1/ai/chat-image")
async def versioned_chat_image(
    request: Request,
    image: UploadFile = File(...),
    message: str = Form(default=""),
    history: str = Form(default="[]"),
):
    return await analyze_chat_image(image, message, history)


@app.post("/api/v1/ai/reindex")
async def reindex_catalog(
    request: Request,
    background_tasks: BackgroundTasks,
):
    reindex.require_admin_secret(request)
    products = await reindex.fetch_latest_catalog()
    catalog.replace_products(products)
    guardrails.refresh_domain_terms(products)
    background_tasks.add_task(reindex.index_catalog_products, list(products))
    return {
        "success": True,
        "message": "Catalog reindex queued",
        "data": {"indexed_count": len(products), "status": "queued"},
    }
