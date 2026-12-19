// Bentuk data JSON hasil `python data-science/scripts/prep_dashboard.py`
// (public/data/ds/*.json). Dipakai bersama oleh seluruh fitur dashboard.

export interface CatalogItem {
  id: number
  name: string
  category: string
  subcategory: string
  brand: string
  description: string
  price_estimate: number
}

export interface RecommendationEntry {
  rank: number
  item_type: 'product' | 'service'
  id: number
  score: number
  reason: string
}

export interface RecommendationModelRow {
  model: string
  'precision@5': number
  'recall@5': number
  'hit_rate@5': number
  coverage: number
  salah_merek: number
}

export interface RecommendationsData {
  is_synthetic_orders: boolean
  products: CatalogItem[]
  services: CatalogItem[]
  recommendations: Record<string, RecommendationEntry[]>
  model_comparison: RecommendationModelRow[]
}
