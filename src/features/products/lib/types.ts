export interface Product {
  id: number
  name: string
  description: string
  price: number | null
  category: string
  image_url: string | null
  created_at: string
  updated_at: string
}

export interface ProductInput {
  name: string
  description: string
  price: number | null
  category: string
  image_url: string | null
}

export type ProductInputErrors = Partial<Record<keyof ProductInput, string>>

export interface RecommendedProduct extends Product {
  rank: number
  score: number
  reason: string
}

export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data?: T
  errors?: unknown
}
