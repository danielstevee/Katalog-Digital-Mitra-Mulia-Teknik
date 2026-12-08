import asyncio
import hashlib
import hmac
import json
import logging
import os
import re
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import httpx
import joblib
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")
INDEX_NAME = "mmt_products"
INTENTS = {"tanya_produk_sparepart", "layanan_servis", "prosedur_pemesanan", "keluhan_teknis_berat"}
OFF_TOPIC_REPLY = ("Maaf, saya hanya dapat membantu informasi katalog kompresor, sparepart, "
                   "layanan servis, dan prosedur pemesanan CV. Mitra Mulia Teknik.")
ESCALATION_REPLY = ("Keluhan ini perlu diperiksa teknisi agar penanganannya aman. Silakan kirim "
                    "detail unit dan foto kondisi ke WhatsApp teknisi kami: ")

MODEL_PATH = BASE_DIR / "models" / "intent_classifier.joblib"
CATALOG_PATH = BASE_DIR / "data" / "catalog" / "mmt_products_clean.json"
MODEL_BUNDLE = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None
MODEL_NAME = MODEL_BUNDLE.get("model_name", "unavailable") if isinstance(MODEL_BUNDLE, dict) else "unavailable"
MODEL = MODEL_BUNDLE.get("pipeline") if isinstance(MODEL_BUNDLE, dict) else MODEL_BUNDLE
try:
    PRODUCTS = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
except (OSError, json.JSONDecodeError):
    PRODUCTS = []

app = FastAPI(title="MMT AI Catalog & WhatsApp Assistant", version="1.0.0")
logger = logging.getLogger("mmt.ai")
CORS_ORIGINS = [origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=False,
                   allow_methods=["GET", "POST", "OPTIONS"],
                   allow_headers=["Content-Type", "Authorization", "X-Hub-Signature-256"])


@app.exception_handler(HTTPException)
async def http_error_handler(request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={
        "success": False, "message": str(exc.detail), "errors": None,
    }, headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(status_code=422, content={
        "success": False, "message": "Request validation failed", "errors": jsonable_encoder(exc.errors()),
    })


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception):
    logger.exception("Unhandled request error", exc_info=exc)
    return JSONResponse(status_code=500, content={
        "success": False, "message": "Internal server error", "errors": None,
    })


class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=20)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


def normalize(text: str) -> str:
    text = text.lower().strip()
    for pattern in (r"\bgak\b", r"\bga\b", r"\bnggak\b", r"\btdk\b"):
        text = re.sub(pattern, "tidak", text)
    text = re.sub(r"\bgimana\b|\bgmn\b", "bagaimana", text)
    text = re.sub(r"\bwa\b", "whatsapp", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    filler = set(MODEL_BUNDLE.get("filler_words", [])) if isinstance(MODEL_BUNDLE, dict) else set()
    return " ".join(token for token in text.split() if token not in filler)


DOMAIN_TERMS = {
    "kompresor", "compressor", "sparepart", "suku cadang", "filter", "oli", "coolant", "separator",
    "airman", "kaeser", "hitachi", "sullair", "kobelco", "atlas copco", "ecoair", "pressure sensor",
    "servis", "service", "teknisi", "maintenance", "perawatan", "order", "pesan", "pemesanan",
    "pembelian", "pelat identitas", "nameplate", "part code", "controller", "auto drain", "air end",
}


def is_in_domain(text: str) -> bool:
    normalized = normalize(text)
    return any(term in normalized for term in DOMAIN_TERMS)


def predict_intent(text: str) -> str:
    if MODEL is None:
        return "tanya_produk_sparepart"
    result = str(MODEL.predict([normalize(text)])[0])
    return result if result in INTENTS else "tanya_produk_sparepart"


def _clients():
    """Create optional clients lazily, so local fallback and health stay available."""
    url, key = os.getenv("OPENSEARCH_URL"), os.getenv("GEMINI_API_KEY")
    if not url or not key:
        return None, None
    from opensearchpy import OpenSearch
    from google import genai
    is_tls = urlparse(url).scheme == "https"
    return OpenSearch(hosts=[url], use_ssl=is_tls, verify_certs=is_tls, timeout=8, max_retries=0), genai.Client(api_key=key)


def _local_search(query: str, top_k: int) -> list[dict[str, Any]]:
    terms = set(normalize(query).split())
    scored = []
    for product in PRODUCTS:
        content = normalize(" ".join(str(product.get(k, "")) for k in ("nama", "brand", "part_type", "deskripsi", "search_text")))
        score = sum(1 for term in terms if term and term in content)
        if score:
            scored.append((score, product))
    scored.sort(key=lambda item: item[0], reverse=True)
    return [dict(item, score=float(score), source="local") for score, item in scored[:top_k]]


def hybrid_search(query: str, top_k: int = 5) -> list[dict[str, Any]]:
    try:
        os_client, gemini_client = _clients()
        if os_client is None:
            return _local_search(query, top_k)
        embedding = gemini_client.models.embed_content(
            model="gemini-embedding-001", contents=query,
            config=__import__("google.genai", fromlist=["types"]).types.EmbedContentConfig(output_dimensionality=768),
        ).embeddings[0].values
        body = {"size": top_k, "query": {"bool": {"should": [
            {"multi_match": {"query": query, "fields": ["nama^3", "brand^2", "part_type^2", "deskripsi", "search_text"], "fuzziness": "AUTO"}},
            {"knn": {"embedding": {"vector": embedding, "k": top_k}}},
        ], "minimum_should_match": 1}}, "_source": ["product_id", "nama", "kategori_asli", "brand", "part_type", "deskripsi", "needs_confirmation"]}
        hits = os_client.search(index=INDEX_NAME, body=body)["hits"]["hits"]
        return [dict(hit["_source"], score=float(hit.get("_score", 0)), source="opensearch") for hit in hits]
    except Exception:
        logger.exception("Hybrid search failed; using local catalog fallback")
        return _local_search(query, top_k)


def generate_reply(message: str, intent: str, products: list[dict[str, Any]]) -> str:
    need_verify = any(bool(p.get("needs_confirmation")) for p in products[:3])
    try:
        _, gemini = _clients()
        if gemini is not None:
            context = [{k: p.get(k) for k in ("product_id", "nama", "brand", "part_type", "deskripsi", "needs_confirmation")} for p in products]
            prompt = ("Anda CS CV. Mitra Mulia Teknik, jawab singkat, sopan dalam Bahasa Indonesia. "
                      "Gunakan hanya konteks katalog. Jangan mengarang harga/stok. Jika needs_confirmation true, "
                      "minta foto pelat identitas atau part code melalui WhatsApp admin. "
                      f"Intent: {intent}\nPertanyaan: {message}\nKonteks: {json.dumps(context, ensure_ascii=False)}")
            response = gemini.models.generate_content(model="gemini-2.5-flash", contents=prompt)
            if response.text:
                answer = response.text.strip()
                if need_verify and "pelat identitas" not in answer.lower() and "part code" not in answer.lower():
                    answer += " Untuk memastikan kecocokan, kirim foto pelat identitas atau part code melalui WhatsApp admin."
                return answer
    except Exception:
        logger.exception("Gemini response generation failed; returning grounded fallback")
    if products:
        names = ", ".join(str(p.get("nama", "produk")) for p in products[:3])
        reply = f"Saya menemukan referensi katalog berikut: {names}. Untuk harga dan stok terkini, silakan konfirmasi ke admin."
    else:
        reply = "Saya belum menemukan kecocokan yang cukup di katalog. Silakan kirim merek, model, atau kode part agar kami bantu cek."
    if need_verify:
        reply += " Mohon kirim foto pelat identitas mesin atau part code melalui WhatsApp admin untuk verifikasi teknisi."
    return reply


def whatsapp_url() -> str:
    number = re.sub(r"\D", "", os.getenv("WHATSAPP_ADMIN_NUMBER", "6281234567890"))
    return f"https://wa.me/{number}"


def handle_chat(message: str) -> dict[str, Any]:
    if not is_in_domain(message):
        return {"intent": "out_of_context", "reply": OFF_TOPIC_REPLY, "escalate_to_wa": False, "whatsapp_url": whatsapp_url(), "sources": []}
    intent = predict_intent(message)
    if intent == "keluhan_teknis_berat":
        return {"intent": intent, "reply": ESCALATION_REPLY + whatsapp_url(), "escalate_to_wa": True, "whatsapp_url": whatsapp_url(), "sources": []}
    products = hybrid_search(message, 5)
    return {"intent": intent, "reply": generate_reply(message, intent, products), "escalate_to_wa": False,
            "whatsapp_url": whatsapp_url(), "sources": products}


@app.get("/health", include_in_schema=False)
def health():
    return {"status": "ok", "model_name": MODEL_NAME, "catalog_products": len(PRODUCTS)}


@app.get("/api/v1/health")
def versioned_health():
    return {"success": True, "message": "AI service is healthy", "data": health()}


@app.post("/api/search", include_in_schema=False)
def search(request: SearchRequest):
    return {"query": request.query, "results": hybrid_search(request.query, request.top_k)}


@app.post("/api/chat", include_in_schema=False)
def chat(request: ChatRequest):
    return handle_chat(request.message)


@app.get("/api/v1/ai/search/semantic")
def semantic_search(q: str = Query(min_length=1, max_length=1000), limit: int = Query(default=10, ge=1, le=20)):
    products = hybrid_search(q, limit)
    results = [{"product_id": p.get("product_id"), "name": p.get("nama"),
                "similarity_score": p.get("score", 0), "brand": p.get("brand"),
                "part_type": p.get("part_type"), "needs_confirmation": p.get("needs_confirmation", False)}
               for p in products]
    return {"success": True, "message": "Semantic search completed", "data": {"results": results}}


@app.post("/api/v1/ai/chat")
def versioned_chat(request: ChatRequest):
    return {"success": True, "message": "Chat response generated", "data": handle_chat(request.message)}


@app.get("/webhook/whatsapp", include_in_schema=False)
def verify_whatsapp(mode: str | None = Query(default=None, alias="hub.mode"),
                    token: str | None = Query(default=None, alias="hub.verify_token"),
                    challenge: str | None = Query(default=None, alias="hub.challenge")):
    if mode == "subscribe" and token and token == os.getenv("WA_VERIFY_TOKEN", "mmt_capstone_verify_2026"):
        return PlainTextResponse(challenge or "")
    raise HTTPException(status_code=403, detail="Verification token tidak valid")


@app.get("/api/v1/whatsapp/webhook")
def verify_whatsapp_v1(mode: str | None = Query(default=None, alias="hub.mode"),
                       token: str | None = Query(default=None, alias="hub.verify_token"),
                       challenge: str | None = Query(default=None, alias="hub.challenge")):
    return verify_whatsapp(mode, token, challenge)


async def send_whatsapp(to: str, body: str) -> None:
    token, phone_id = os.getenv("WA_ACCESS_TOKEN"), os.getenv("WA_PHONE_NUMBER_ID")
    if not token or not phone_id:
        return
    url = f"https://graph.facebook.com/v20.0/{phone_id}/messages"
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    payload = {"messaging_product": "whatsapp", "to": to, "type": "text", "text": {"body": body}}
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(url, headers=headers, json=payload)
        response.raise_for_status()


@app.post("/webhook/whatsapp", include_in_schema=False)
async def whatsapp_webhook(request: Request):
    raw_body = await request.body()
    app_secret = os.getenv("WA_APP_SECRET")
    if app_secret:
        signature = request.headers.get("X-Hub-Signature-256", "")
        expected = "sha256=" + hmac.new(app_secret.encode(), raw_body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            raise HTTPException(status_code=401, detail="Webhook signature tidak valid")
    try:
        payload = json.loads(raw_body)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail="Payload webhook tidak valid") from exc
    messages = []
    for entry in payload.get("entry", []):
        for change in entry.get("changes", []):
            for message in change.get("value", {}).get("messages", []):
                if message.get("type") == "text":
                    messages.append((message.get("from"), message.get("text", {}).get("body", "")))
    for sender, text in messages:
        if sender and text.strip():
            result = await asyncio.to_thread(handle_chat, text)
            await send_whatsapp(sender, result["reply"])
    return {"status": "ok", "processed": len(messages)}


@app.post("/api/v1/whatsapp/webhook")
async def whatsapp_webhook_v1(request: Request):
    return await whatsapp_webhook(request)
