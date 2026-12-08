"""Offline regression checks for out-of-domain rejection and four intent routes."""
from pathlib import Path
import sys

SERVICE_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SERVICE_DIR))
from app.main import handle_chat, predict_intent

OUT_OF_CONTEXT = [
    "Bagaimana cuaca Surabaya besok?", "Siapa presiden Indonesia sekarang?", "Buatkan resep nasi goreng",
    "Tolong jelaskan cara membuat website dengan Python", "Berapa hasil 17 dikali 23?",
    "Rekomendasikan film komedi akhir pekan ini", "Apa ibu kota negara Jepang?",
    "Buatkan puisi tentang persahabatan", "Bagaimana cara menanam cabai di rumah?",
    "Jadwal pertandingan sepak bola malam ini kapan?",
]
IN_DOMAIN = [
    ("ada oil filter Atlas Copco?", "tanya_produk_sparepart"),
    ("butuh separator Kaeser", "tanya_produk_sparepart"),
    ("jual oli screw Hitachi?", "tanya_produk_sparepart"),
    ("bisa servis kompresor di Surabaya?", "layanan_servis"),
    ("minta teknisi maintenance Airman", "layanan_servis"),
    ("bagaimana prosedur pesan sparepart?", "prosedur_pemesanan"),
    ("cara order filter Kobelco lewat WhatsApp?", "prosedur_pemesanan"),
    ("kompresor overheat dan mati mendadak", "keluhan_teknis_berat"),
]


def main():
    rows = []
    for query in OUT_OF_CONTEXT:
        result = handle_chat(query)
        passed = result["intent"] == "out_of_context" and not result["sources"]
        rows.append(("Out-of-context", query, result["intent"], "PASS" if passed else "FAIL"))
    for query, expected in IN_DOMAIN:
        actual = predict_intent(query)
        passed = actual == expected
        rows.append(("In-domain", query, actual, "PASS" if passed else f"FAIL (expected {expected})"))
    lines = ["# Hasil Pengujian Guardrail", "", "Pengujian berjalan lokal tanpa memanggil OpenSearch atau Gemini.", "",
             "| Kategori | Pertanyaan | Hasil deteksi | Status |", "|---|---|---|---|"]
    lines.extend(f"| {kind} | {query} | `{actual}` | {status} |" for kind, query, actual, status in rows)
    passed_count = sum(status == "PASS" for _, _, _, status in rows)
    lines += ["", f"**Ringkasan: {passed_count}/{len(rows)} lulus.**", ""]
    output = SERVICE_DIR / "data" / "evaluation" / "guardrail_test_results.md"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    if passed_count != len(rows):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
