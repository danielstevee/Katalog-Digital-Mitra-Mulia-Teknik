// Bentuk data produk katalog. Penamaan mengikuti API contract (snake_case)
// supaya nanti mudah diganti dari store localStorage ke fetch('/api/v1/...').
// Sumber kebenaran field: src/db/schema.ts dan docs/SCHEMA_CONTRACT.md.

export type ProductStatus = 'draft' | 'published'

export interface Product {
  id: number
  name: string
  description: string
  /** Rupiah, bulat, minimal 0 */
  price: number
  category: string
  /** Pasangan kunci–nilai string */
  specifications: Record<string, string>
  /** Nama produk lain yang kompatibel */
  compatibility: string[]
  /** Alamat foto; null saat belum ada */
  image_url: string | null
  status: ProductStatus
  created_at: string
  updated_at: string
}

/** Payload tambah produk dari form admin (id dan timestamp diisi store). */
export interface ProductInput {
  name: string
  description: string
  price: number
  category: string
  specifications: Record<string, string>
  compatibility: string[]
  image_url: string | null
  status: ProductStatus
}

/** Pesan error per field hasil validasi form. */
export type ProductInputErrors = Partial<Record<keyof ProductInput, string>>
