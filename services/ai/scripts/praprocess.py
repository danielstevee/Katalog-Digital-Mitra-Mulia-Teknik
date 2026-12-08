import json
import re
import pandas as pd
import json
from pathlib import Path
import re
import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[1] / "data" / "catalog"

INPUT_CSV = BASE_DIR / "List Produk MMT - Dengan Deskripsi.csv"
INDEX_NAME = "mmt_products"

OUTPUT_CSV = BASE_DIR / "mmt_products_clean.csv"
OUTPUT_JSON = BASE_DIR / "mmt_products_clean.json"
OUTPUT_BULK_NDJSON = BASE_DIR / "mmt_products_bulk.ndjson"

# Urutkan merek multi-kata lebih dulu agar tidak terpotong saat pencocokan regex
BRAND_PATTERNS = [
    ("ATLAS COPCO", "Atlas Copco"),
    ("INGERSOLL RAND", "Ingersoll Rand"),
    ("GARDNER DENVER", "Gardner Denver"),
    ("ANESTIWATA", "Anest Iwata"),
    ("ANEST IWATA", "Anest Iwata"),
    ("LUX AIR", "Lux Air"),
    ("ECOOIL", "Ecooil"),
    ("ECOAIR", "Ecoair"),
    ("KAESER", "Kaeser"),
    ("HITACHI", "Hitachi"),
    ("SULLAIR", "Sullair"),
    ("AIRMAN", "Airman"),
    ("ARCOMP", "Arcomp"),
    ("BELLAIR", "Bellair"),
    ("BOREAS", "Boreas"),
    ("CECCATO", "Ceccato"),
    ("CHAMPION", "Champion"),
    ("COMPAIR", "CompAir"),
    ("DEHAHA", "Dehaha"),
    ("EKOMAK", "Ekomak"),
    ("HYDROVANE", "Hydrovane"),
    ("JAGUAR", "Jaguar"),
    ("JIEBAO", "Jiebao"),
    ("KOBELCO", "Kobelco"),
    ("KOINTEC", "Kointec"),
    ("LINGHEIN", "Linghein"),
    ("MEIJI", "Meiji"),
    ("NAKAHARA", "Nakahara"),
    ("QUINCY", "Quincy"),
    ("SHARK", "Shark"),
    ("SWAN", "Swan"),
    ("TALVZG", "Talvzg"),
    ("TANABE", "Tanabe"),
    ("PUMA", "Puma"),
    ("EFT", "EFT"),
    ("ION", "ION"),
    ("OSG", "OSG"),
    ("QQF", "QQF"),
    ("MAM", "MAM"),
]

CONFIRM_REGEX = re.compile(
    r"foto|label|pelat identitas|bentuk atau kode barang|bukan menyebutkan satu sparepart",
    re.IGNORECASE,
)


def extract_brand(nama: str) -> str:
    nama_upper = nama.upper()
    for pattern, canonical in BRAND_PATTERNS:
        if re.search(rf"\b{re.escape(pattern)}\b", nama_upper):
            return canonical
    return "Umum / Multi-Brand"


def extract_part_type(nama: str, kategori: str) -> str:
    n, k = nama.upper(), kategori.upper()
    if k == "AUTO DRAIN" or "AUTO DRAIN" in n:
        return "Auto Drain Valve"
    if k == "CONTROLLER" or "CONTROLLER" in n:
        return "Controller Kompresor"
    if k == "MECH SEAL" or "MECH SEAL" in n or "MECHANICAL SEAL" in n:
        return "Mechanical Seal"
    if k == "OLI" or n.startswith("OLI ") or n.startswith("OIL "):
        return "Oli / Coolant Kompresor"
    if k == "PREFILTER AFTERFILTER" or "PREFILTER" in n or "AFTERFILTER" in n:
        return "Prefilter / Afterfilter"
    if k == "PRESSURE SENSOR" or "PRESSURE SENSOR" in n:
        return "Pressure Sensor"
    if k == "PRESSURE SWITCH" or "PRESSURE SWITCH" in n:
        return "Pressure Switch"
    if k == "THERMOSTAT" or "THERMOSTAT" in n:
        return "Thermostat Kompresor"
    if "ELEMENT SEPARATOR" in n or "SEPARATOR" in n:
        return "Element Separator"
    if "OIL FILTER" in n:
        return "Oil Filter"
    if "AIR FILTER" in n:
        return "Air Filter"
    if "FILTER" in n:
        return "Sparepart Filter"
    return "Unit / Seri Kompresor"


def main():
    # 1. Baca CSV dengan pemisah titik koma
    df = pd.read_csv(INPUT_CSV, sep=";")
    for col in ["Nama", "Kategori", "Deskripsi"]:
        df[col] = df[col].astype(str).str.strip()

    # 2. Hapus duplikat berdasarkan Nama (menghapus duplikat SULLAIR LS10)
    df = df.drop_duplicates(subset=["Nama"], keep="first").reset_index(drop=True)

    # 3. Ekstraksi atribut & penyusunan teks gabungan untuk pencarian
    df["product_id"] = [f"MMT-{i + 1:03d}" for i in range(len(df))]
    df["brand"] = df["Nama"].apply(extract_brand)
    df["part_type"] = df.apply(
        lambda r: extract_part_type(r["Nama"], r["Kategori"]), axis=1
    )
    df["needs_confirmation"] = df["Deskripsi"].apply(
        lambda d: bool(CONFIRM_REGEX.search(d))
    )
    df["search_text"] = df.apply(
        lambda r: (
            f"{r['Nama']} | Jenis: {r['part_type']} | Merek: {r['brand']} | "
            f"Kategori: {r['Kategori']} | {r['Deskripsi']}"
        ),
        axis=1,
    )

    # 4. Susun ulang kolom dan simpan CSV bersih
    clean_cols = [
        "product_id",
        "Nama",
        "Kategori",
        "brand",
        "part_type",
        "Deskripsi",
        "needs_confirmation",
        "search_text",
    ]
    df[clean_cols].to_csv(OUTPUT_CSV, index=False, encoding="utf-8")

    # 5. Bangun list dokumen JSON
    documents = [
        {
            "product_id": r["product_id"],
            "nama": r["Nama"],
            "kategori_asli": r["Kategori"],
            "brand": r["brand"],
            "part_type": r["part_type"],
            "deskripsi": r["Deskripsi"],
            "needs_confirmation": bool(r["needs_confirmation"]),
            "search_text": r["search_text"],
        }
        for _, r in df.iterrows()
    ]

    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(documents, f, indent=2, ensure_ascii=False)

    # 6. Bangun NDJSON untuk Elasticsearch / OpenSearch _bulk API
    with open(OUTPUT_BULK_NDJSON, "w", encoding="utf-8") as f:
        for doc in documents:
            action = {"index": {"_index": INDEX_NAME, "_id": doc["product_id"]}}
            f.write(json.dumps(action, ensure_ascii=False) + "\n")
            f.write(json.dumps(doc, ensure_ascii=False) + "\n")

    print(f"Selesai! {len(documents)} produk unik berhasil diproses.")
    print(f"- CSV bersih : {OUTPUT_CSV}")
    print(f"- JSON       : {OUTPUT_JSON}")
    print(f"- Bulk NDJSON: {OUTPUT_BULK_NDJSON}")


if __name__ == "__main__":
    main()
