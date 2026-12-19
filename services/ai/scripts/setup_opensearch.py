import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse
from dotenv import load_dotenv
from google import genai
from google.genai import types
from opensearchpy import OpenSearch, helpers

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")

INPUT_JSON = BASE_DIR / "data" / "catalog" / "mmt_products_clean.json"
INDEX_NAME = "mmt_products"

OPENSEARCH_URL = os.getenv("OPENSEARCH_URL")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not OPENSEARCH_URL or not GEMINI_API_KEY:
    raise ValueError("Pastikan OPENSEARCH_URL dan GEMINI_API_KEY sudah diisi di UMKM/.env")

os_client = OpenSearch(
    hosts=[OPENSEARCH_URL],
    use_ssl=urlparse(OPENSEARCH_URL).scheme == "https",
    verify_certs=urlparse(OPENSEARCH_URL).scheme == "https",
)

gemini_client = genai.Client(api_key=GEMINI_API_KEY)


def get_embedding(text: str) -> list[float]:
    response = gemini_client.models.embed_content(
        model="gemini-embedding-001",
        contents=text,
        config=types.EmbedContentConfig(output_dimensionality=768),
    )
    return response.embeddings[0].values


def create_index():
    if os_client.indices.exists(index=INDEX_NAME):
        os_client.indices.delete(index=INDEX_NAME)
        print(f"Index lama '{INDEX_NAME}' dihapus.")

    index_body = {
        "settings": {
            "index": {
                "knn": True
            }
        },
        "mappings": {
            "properties": {
                "product_id": {"type": "keyword"},
                "nama": {
                    "type": "text",
                    "fields": {"keyword": {"type": "keyword"}},
                },
                "kategori_asli": {"type": "keyword"},
                "brand": {"type": "keyword"},
                "part_type": {"type": "keyword"},
                "deskripsi": {"type": "text"},
                "needs_confirmation": {"type": "boolean"},
                "search_text": {"type": "text"},
                "embedding": {
                    "type": "knn_vector",
                    "dimension": 768,
                    "method": {
                        "name": "hnsw",
                        "space_type": "cosinesimil",
                        "engine": "lucene",
                    },
                },
            }
        },
    }

    os_client.indices.create(index=INDEX_NAME, body=index_body)
    print(f"Index baru '{INDEX_NAME}' berhasil dibuat.")


def main():
    create_index()

    with open(INPUT_JSON, "r", encoding="utf-8") as f:
        products = json.load(f)

    actions = []
    total = len(products)
    print(f"Memulai proses embedding untuk {total} produk...")

    for i, item in enumerate(products, start=1):
        item["embedding"] = get_embedding(item["search_text"])
        actions.append(
            {
                "_index": INDEX_NAME,
                "_id": item["product_id"],
                "_source": item,
            }
        )
        print(f"[{i}/{total}] Diproses: {item['product_id']} - {item['nama']}")
        time.sleep(0.15)

    success, _ = helpers.bulk(os_client, actions)
    os_client.indices.refresh(index=INDEX_NAME)
    print(f"\nSelesai! {success} produk berhasil diunggah ke OpenSearch.")


if __name__ == "__main__":
    main()
