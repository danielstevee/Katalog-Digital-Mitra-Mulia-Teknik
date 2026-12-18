"""
Aturan perapian katalog (sama dengan Dataset/generate_dummy_data.py).

Dipakai untuk produk baru dari Supabase: cukup nama, kategori, dan deskripsi;
merek, subkategori, kelompok, dan merek kompatibel diturunkan otomatis dari nama.
"""
import re

import pandas as pd

BRANDS = [  # urutan penting: yang lebih panjang dulu
    "ATLAS COPCO", "GARDNER DENVER", "INGERSOLL RAND", "LUX AIR", "ANESTIWATA",
    "KAESER", "HITACHI", "SULLAIR", "ECOAIR", "AIRMAN", "ARCOMP", "BELLAIR",
    "BOREAS", "CECCATO", "CHAMPION", "COMPAIR", "DEHAHA", "EFT", "EKOMAK",
    "HYDROVANE", "ION", "JAGUAR", "JIEBAO", "KOBELCO", "KOINTEC", "LINGHEIN",
    "MEIJI", "NAKAHARA", "OSG", "PUMA", "QQF", "QUINCY", "SHARK", "SWAN",
    "TALVZG", "TANABE", "ECOOIL",
]
BRAND_CLEAN = {"ANESTIWATA": "ANEST IWATA"}
AFTERMARKET = {"ARCOMP", "ION", "NAKAHARA", "TALVZG", "TANABE", "ECOOIL"}

GROUP = {
    "UNIT KOMPRESOR": "Unit Kompresor",
    "OLI": "Oli & Fluida",
    "OIL FILTER": "Filtrasi", "AIR FILTER": "Filtrasi", "SEPARATOR": "Filtrasi",
    "PREFILTER AFTERFILTER": "Filtrasi", "AUTO DRAIN": "Filtrasi",
    "CONTROLLER": "Kontrol & Sensor", "SPAREPART CONTROLLER": "Kontrol & Sensor",
    "PRESSURE SENSOR": "Kontrol & Sensor", "PRESSURE SWITCH": "Kontrol & Sensor",
    "THERMOSTAT": "Kontrol & Sensor",
    "MECH SEAL": "Sparepart Mekanis", "SPAREPART MEREK": "Sparepart Mekanis",
}


def extract_brand(name: str) -> str:
    for b in BRANDS:
        if re.search(rf"\b{re.escape(b)}\b", name):
            return BRAND_CLEAN.get(b, b)
    return "UMUM"


def subcategory(name: str, category: str) -> str:
    n, k = name, (category or "LAIN-LAIN").strip().upper()
    if k == "CONTROLLER":
        return "SPAREPART CONTROLLER" if n.startswith("SPAREPART") else "CONTROLLER"
    if k not in ("LAIN-LAIN", ""):
        return k
    if "SEPARATOR" in n:
        return "SEPARATOR"
    if "OIL FILTER" in n:
        return "OIL FILTER"
    if "AIR FILTER" in n or "SPAREPART FILTER" in n:
        return "AIR FILTER"
    brand = extract_brand(n)
    rest = n.replace(brand.replace(" ", ""), "").replace(brand, "").strip()
    return "SPAREPART MEREK" if rest == "" else "UNIT KOMPRESOR"


def compatible_brand(name: str, sub: str, brand: str) -> str:
    if sub == "UNIT KOMPRESOR":
        return brand
    if brand == "UMUM" or brand in AFTERMARKET:
        if sub == "CONTROLLER":
            return "UMUM (merek ekonomis)"
        if "PISTON" in name:
            return "UMUM (kompresor piston)"
        if "ION 100HP" in name:
            return "UMUM (kompresor >= 75 kW)"
        return "UMUM"
    return brand


def enrich_products(raw: pd.DataFrame) -> pd.DataFrame:
    """raw: kolom id, name, category, description, (opsional) brand -> katalog siap dipakai model."""
    df = raw.copy()
    df["name"] = df["name"].astype(str).str.strip().str.upper()
    df["category"] = df.get("category", pd.Series("LAIN-LAIN", index=df.index)).fillna("LAIN-LAIN").astype(str)
    df["description"] = df.get("description", pd.Series("", index=df.index)).fillna("").astype(str)
    given = df.get("brand", pd.Series(None, index=df.index))
    brand = [b.strip().upper() if isinstance(b, str) and b.strip() else extract_brand(n)
             for b, n in zip(given, df["name"])]
    sub = [subcategory(n, c) for n, c in zip(df["name"], df["category"])]
    return pd.DataFrame({
        "key": "product:" + df["id"].astype(int).astype(str),
        "item_type": "product",
        "id": df["id"].astype(int),
        "nama": df["name"],
        "subkategori": sub,
        "kelompok": [GROUP.get(s, "Lainnya") for s in sub],
        "kategori_layanan": ["Penjualan Unit" if s == "UNIT KOMPRESOR" else "Pengadaan Spareparts" for s in sub],
        "merek_kompatibel": [compatible_brand(n, s, b) for n, s, b in zip(df["name"], sub, brand)],
        "deskripsi": df["description"],
    })


def from_items_csv(items: pd.DataFrame) -> pd.DataFrame:
    """items.csv (hasil generator) -> format katalog yang sama dengan enrich_products."""
    return pd.DataFrame({
        "key": items.tipe.map({"produk": "product", "jasa": "service"}) + ":" + items.api_id.astype(int).astype(str),
        "item_type": items.tipe.map({"produk": "product", "jasa": "service"}),
        "id": items.api_id.astype(int),
        "nama": items.nama,
        "subkategori": items.subkategori,
        "kelompok": items.kelompok,
        "kategori_layanan": items.kategori_layanan,
        "merek_kompatibel": items.merek_kompatibel,
        "deskripsi": items.deskripsi.fillna(""),
    })
