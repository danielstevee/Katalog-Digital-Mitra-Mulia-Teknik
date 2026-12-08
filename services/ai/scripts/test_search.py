import os
from pathlib import Path
from urllib.parse import urlparse
from dotenv import load_dotenv
from google import genai
from google.genai import types
from opensearchpy import OpenSearch

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

INDEX_NAME = "mmt_products"

os_client = OpenSearch(
    hosts=[os.getenv("OPENSEARCH_URL")],
    use_ssl=(os.getenv("OPENSEARCH_URL", "").startswith("https://")),
    verify_certs=(os.getenv("OPENSEARCH_URL", "").startswith("https://")),
)
gemini_client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


def search_products(query: str, top_k: int = 3):
    res = gemini_client.models.embed_content(
        model="gemini-embedding-001",
        contents=query,
        config=types.EmbedContentConfig(output_dimensionality=768),
    )
    query_vector = res.embeddings[0].values

    body = {
        "size": top_k,
        "query": {
            "bool": {
                "should": [
                    {
                        "multi_match": {
                            "query": query,
                            "fields": ["nama^3", "brand^2", "part_type^2", "deskripsi"],
                            "fuzziness": "AUTO",
                        }
                    },
                    {
                        "knn": {
                            "embedding": {
                                "vector": query_vector,
                                "k": top_k,
                            }
                        }
                    },
                ]
            }
        },
        "_source": ["product_id", "nama", "brand", "part_type", "needs_confirmation"],
    }

    hits = os_client.search(index=INDEX_NAME, body=body)["hits"]["hits"]
    print(f"\nHasil pencarian untuk: '{query}'")
    for rank, hit in enumerate(hits, start=1):
        src = hit["_source"]
        print(
            f"{rank}. [{src['product_id']}] {src['nama']} "
            f"(Merek: {src['brand']} | Jenis: {src['part_type']} | "
            f"Konfirmasi Foto: {src['needs_confirmation']}) [Score: {hit['_score']:.2f}]"
        )


if __name__ == "__main__":
    search_products("saringan oli buat kompresor atlas copco")
    search_products("katup pembuangan air otomatis tangki")
    search_products("oli mesin screw kaeser")
