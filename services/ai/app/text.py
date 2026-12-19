"""Shared text normalization helpers."""

import re

from .config import MODEL_BUNDLE


def normalize(text: str) -> str:
    text = text.lower().strip()
    # Expand multi-word component synonyms before punctuation/token handling.
    phrase_replacements = {
        "saringan oli": "oil filter",
        "filter pelumas": "oil filter",
        "oilfilter": "oil filter",
        "saringan udara": "air filter",
        "airfilter": "air filter",
        "separator oli": "separator",
        "oil separator": "separator",
        "minyak kompresor": "oli",
        "pelumas": "oli",
    }
    for source, target in sorted(phrase_replacements.items(), key=lambda item: -len(item[0])):
        text = re.sub(rf"\b{re.escape(source)}\b", target, text)
    replacements = {
        "brp": "berapa", "hrg": "harga", "bgt": "banget",
        "kompreser": "kompresor", "selenoid": "solenoid",
        "spartpart": "sparepart", "sperpart": "sparepart",
        "filtter": "filter",
        "nego": "negosiasi", "ppn": "faktur pajak",
    }
    for source, target in replacements.items():
        text = re.sub(rf"\b{source}\b", target, text)
    for pattern in (r"\bgak\b", r"\bga\b", r"\bnggak\b", r"\btdk\b"):
        text = re.sub(pattern, "tidak", text)
    text = re.sub(r"\bgimana\b|\bgmn\b", "bagaimana", text)
    text = re.sub(r"\bwa\b", "whatsapp", text)
    text = re.sub(r"[^\w\s]", " ", text, flags=re.UNICODE)
    filler = (
        set(MODEL_BUNDLE.get("filler_words", []))
        if isinstance(MODEL_BUNDLE, dict)
        else set()
    )
    return " ".join(token for token in text.split() if token not in filler)
