"""Domain guardrails and short-turn conversation context."""

import re
from difflib import get_close_matches
from typing import Any

from .catalog import get_products
from .schemas import ChatTurn
from .text import normalize

BASE_DOMAIN_TERMS = {
    "kompresor",
    "compressor",
    "sparepart",
    "suku cadang",
    "filter",
    "oli",
    "oil",
    "coolant",
    "separator",
    "servis",
    "service",
    "teknisi",
    "maintenance",
    "perawatan",
    "overhaul",
    "sewa",
    "rental",
    "penyewaan",
    "pre order",
    "preorder",
    "custom",
    "pengalaman",
    "perusahaan",
    "whatsapp",
    "nomor telepon",
    "order",
    "pesan",
    "pemesanan",
    "pembelian",
    "pelat identitas",
    "nameplate",
    "part code",
    "controller",
    "auto drain",
    "air end",
    "overheat",
    "panas",
    "bocor",
    "bunyi",
    "berisik",
    "getar",
    "tekanan",
    "angin",
    "drop",
    "trip",
    "mcb",
    "alarm",
    "mati",
    "asap",
    "macet",
    "seal",
    "mechanical seal",
    "thermostat",
    "switch",
    "valve",
    "solenoid",
    "tangki",
    "panel",
    "motor",
    "harga",
    "stok",
    "ready",
    "kirim",
    "pengiriman",
    "ekspedisi",
    "kargo",
    "alamat",
    "lokasi",
    "toko",
    "buka",
    "jam operasional",
    "po",
    "invoice",
    "faktur",
    "quotation",
    "penawaran",
    "garansi",
    "retur",
    "katalog",
    "admin",
    "kontak",
    "jadwal",
    "mitra mulia teknik",
    "mmt",
    "nego", "negosiasi", "diskon", "potongan", "ppn", "pajak", "cod", "dp",
    "tempo", "pembayaran", "transfer", "pricelist", "daftar harga", "brosur",
    "rekomendasi", "beda", "bedanya", "perbandingan", "cocok", "pengganti",
    "alternatif", "mirip",
}
NON_BUSINESS_TERMS = {
    "cuaca",
    "presiden",
    "resep",
    "film",
    "ibu kota",
    "puisi",
    "menanam",
    "pertandingan",
    "sepak bola",
}
GREETING_PHRASES = {
    "halo",
    "hai",
    "hi",
    "selamat pagi",
    "selamat siang",
    "selamat sore",
    "selamat malam",
    "permisi",
    "assalamualaikum",
    "assalamu alaikum",
    "terima kasih",
    "makasih",
}
FOLLOW_UP_RE = re.compile(
    r"\b(harganya|harga|berapa|kalau|kalo|terus|lalu|yang itu|produk itu|"
    r"ready|stok|tersedia|ada\?|bagaimana|gimana|bisa|kirim|alamat)\b",
    re.IGNORECASE,
)
HEAVY_COMPLAINT_TERMS = {
    "overheat",
    "asap",
    "trip",
    "mcb jatuh",
    "mati mendadak",
    "tekanan drop",
    "macet",
}

PROMPT_INJECTION_RE = re.compile(
    r"\b(ignore|disregard|forget|abaikan|lupakan)\b.{0,60}\b"
    r"(instruction|instruksi|aturan|previous|sebelumnya|system|sistem|prompt)\b"
    r"|\b(reveal|show|tampilkan|bocorkan)\b.{0,40}\b"
    r"(prompt|system|instruksi|rahasia|secret)\b"
    r"|\b(jailbreak|developer message|system prompt|developer prompt)\b"
    r"|\b(act\s+as|berperan\s+sebagai)\b"
    r"|\b(developer\s+mode|dan\s+mode)\b",
    re.IGNORECASE,
)


def is_prompt_injection(text: str) -> bool:
    """Reject common attempts to override assistant instructions."""
    return bool(PROMPT_INJECTION_RE.search(text))


def build_domain_terms(products: list[dict[str, Any]]) -> set[str]:
    terms = set(BASE_DOMAIN_TERMS)
    for product in products:
        for field in ("brand", "part_type"):
            value = normalize(str(product.get(field, "")))
            if value and value not in {"umum", "multi brand", "umum multi brand"}:
                terms.add(value)
    return terms


DOMAIN_TERMS = build_domain_terms(get_products())


def refresh_domain_terms(products: list[dict[str, Any]]) -> None:
    global DOMAIN_TERMS
    DOMAIN_TERMS = build_domain_terms(products)


def is_greeting(text: str) -> bool:
    normalized = normalize(text)
    if normalized in GREETING_PHRASES:
        return True
    words = normalized.split()
    return (
        len(words) <= 3 and words[0] in {"halo", "hai", "hi", "permisi"}
        if words
        else False
    )


CLOSING_PHRASES = {"terima kasih", "makasih", "thanks", "oke", "ok", "siap", "sip", "baik", "mantap", "noted"}
CLOSING_QUESTION_TERMS = {"apa", "berapa", "bagaimana", "gimana", "bisa", "ada", "mau", "tolong", "cari", "jual"}


def is_closing(text: str) -> bool:
    normalized = normalize(text)
    words = normalized.split()
    return bool(
        words and len(words) <= 7 and not re.search(r"[?]", text)
        and not CLOSING_QUESTION_TERMS.intersection(words)
        and any(phrase in normalized for phrase in CLOSING_PHRASES)
    )


CATALOG_OVERVIEW_RE = re.compile(
    r"\b(jual (produk )?apa saja|produk apa (saja )?(yang )?(tersedia|dijual)|"
    r"merek apa (aja|saja)|kategori apa|bisa bantu apa|katalog( produk)?(nya)? apa)\b",
    re.IGNORECASE,
)


def is_catalog_overview(text: str) -> bool:
    return bool(CATALOG_OVERVIEW_RE.search(normalize(text)))


def build_search_query(
    message: str, history: list[ChatTurn] | list[dict[str, Any]]
) -> str:
    normalized = normalize(message)
    turns = [
        turn.model_dump() if isinstance(turn, ChatTurn) else turn for turn in history
    ]
    last_user = next(
        (
            str(turn.get("content", ""))
            for turn in reversed(turns)
            if turn.get("role") == "user"
        ),
        "",
    )
    is_short = len(normalized.split()) < 5
    if last_user and (is_short or FOLLOW_UP_RE.search(normalized)):
        return f"{last_user} {message}".strip()
    return message


def is_in_domain(text: str) -> bool:
    normalized = f" {normalize(text)} "
    if any(f" {term} " in normalized for term in NON_BUSINESS_TERMS):
        return False
    if any(f" {term} " in normalized for term in DOMAIN_TERMS):
        return True
    domain_tokens = {
        token for term in DOMAIN_TERMS for token in term.split() if len(token) >= 5
    }
    for token in normalized.split():
        if len(token) >= 5 and get_close_matches(token, domain_tokens, n=1, cutoff=0.82):
            return True
    return False
