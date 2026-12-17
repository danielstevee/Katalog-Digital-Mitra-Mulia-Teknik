import type {
  ApiEnvelope,
  Product,
  ProductFeedback,
  ProductInput,
  RecommendedProduct,
} from './types'

export class ProductApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors?: unknown,
  ) {
    super(message)
    this.name = 'ProductApiError'
  }
}

async function request<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(input, init)
  } catch {
    throw new ProductApiError(
      'Server katalog tidak dapat dihubungi. Pastikan aplikasi dan PostgreSQL berjalan.',
      0,
    )
  }

  let payload: ApiEnvelope<T>
  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    throw new ProductApiError('Response server tidak valid.', response.status)
  }

  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new ProductApiError(
      payload.message || 'Permintaan produk gagal.',
      response.status,
      payload.errors,
    )
  }

  return payload.data
}

function adminHeaders(adminSecret: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    'X-Admin-Secret': adminSecret,
  }
}

export function fetchProducts(): Promise<Product[]> {
  return request<Product[]>('/api/v1/products')
}

export function fetchProduct(id: number): Promise<Product> {
  return request<Product>(`/api/v1/products/${id}`)
}

export function fetchProductRecommendations(
  id: number,
): Promise<RecommendedProduct[]> {
  return request<RecommendedProduct[]>(
    `/api/v1/products/${id}/recommendations`,
  )
}

export function fetchProductFeedbacks(id: number): Promise<ProductFeedback[]> {
  return request<ProductFeedback[]>(`/api/v1/products/${id}/feedbacks`)
}

export function createProduct(
  input: ProductInput,
  adminSecret: string,
): Promise<Product> {
  return request<Product>('/api/v1/products', {
    method: 'POST',
    headers: adminHeaders(adminSecret),
    body: JSON.stringify(input),
  })
}

export function updateProduct(
  id: number,
  input: ProductInput,
  adminSecret: string,
): Promise<Product> {
  return request<Product>(`/api/v1/products/${id}`, {
    method: 'PATCH',
    headers: adminHeaders(adminSecret),
    body: JSON.stringify(input),
  })
}

export function deleteProduct(id: number, adminSecret: string): Promise<{ id: number }> {
  return request<{ id: number }>(`/api/v1/products/${id}`, {
    method: 'DELETE',
    headers: { 'X-Admin-Secret': adminSecret },
  })
}

export async function uploadProductImage(
  file: File,
  adminSecret: string,
): Promise<string> {
  const form = new FormData()
  form.set('file', file)

  const data = await request<{ image_url: string }>(
    '/api/v1/uploads/product-image',
    {
      method: 'POST',
      headers: { 'X-Admin-Secret': adminSecret },
      body: form,
    },
  )
  return data.image_url
}
