"""Intent classifier adapter."""

from .config import MODEL
from .text import normalize

INTENTS = {
    "tanya_produk_sparepart",
    "layanan_servis",
    "prosedur_pemesanan",
    "keluhan_teknis_berat",
}


def predict_intent(text: str) -> str:
    if MODEL is None:
        return "tanya_produk_sparepart"
    result = str(MODEL.predict([normalize(text)])[0])
    return result if result in INTENTS else "tanya_produk_sparepart"
