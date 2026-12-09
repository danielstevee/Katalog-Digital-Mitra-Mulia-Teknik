// Bentuk data JSON hasil `python data-science/scripts/prep_dashboard.py`
// (public/data/ds/*.json). Dipakai bersama oleh seluruh fitur dashboard.

export interface DashboardItem {
  id: string
  name: string
  type: 'produk' | 'jasa'
}

/** Baris order: [tanggal, idx kategori, idx status, nilai, respon (jam), jam kerja 0/1, idx sektor] */
export type OrderRow = [string, number, number, number, number, number, number]

/** Baris item: [indeks order, indeks item] */
export type LineRow = [number, number]

export interface DashboardData {
  is_synthetic: boolean
  generated_from: string
  categories: string[]
  sectors: string[]
  items: DashboardItem[]
  orders: OrderRow[]
  orders_columns: string[]
  status_labels: string[]
  lines: LineRow[]
}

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

export interface CancelScenario {
  key: string
  label: string
}

export interface PriorityExample {
  order_id: string
  date: string
  scenario: string
  sector: string
  city: string
  response_hours: number
  risk: number
  status: string
}

export interface CancelModelRow {
  model: string
  threshold: string
  f1: number
  precision: number
  recall: number
  roc_auc: number
  pr_auc: number
}

export interface CancelRiskData {
  is_synthetic: boolean
  model: string
  threshold: number
  scenarios: CancelScenario[]
  response_hours: number[]
  /** grid[skenario][jenis_hari][jam_masuk] = peluang batal per nilai lama respon */
  grid: Record<string, Record<string, Record<string, number[]>>>
  priority_examples: PriorityExample[]
  model_comparison: CancelModelRow[]
}
