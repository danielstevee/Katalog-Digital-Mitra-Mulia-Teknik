import { getStoredSessionToken } from '@/features/admin-dashboard/lib/auth'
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

const REQUEST_TIMEOUT_MS = 15_000

async function request<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  let response: Response
  try {
    const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    const signal = init?.signal
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal
    response = await fetch(input, { ...init, signal })
  } catch (error) {
    const name = error instanceof Error ? error.name : ''
    if (name === 'TimeoutError') {
      throw new ProductApiError(
        `Waktu tunggu server habis (${REQUEST_TIMEOUT_MS / 1000} detik). Silakan coba lagi.`,
        408,
      )
    }
    if (name === 'AbortError') throw error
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

function adminAuthHeaders(json = false): HeadersInit {
  const sessionToken = getStoredSessionToken()
  if (!sessionToken) {
    throw new ProductApiError(
      'Sesi admin tidak ditemukan. Silakan masuk ulang ke dashboard.',
      401,
    )
  }

  return json
    ? {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      }
    : {
        Authorization: `Bearer ${sessionToken}`,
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
  return request<RecommendedProduct[]>(`/api/v1/products/${id}/recommendations`)
}

export function fetchProductFeedbacks(id: number): Promise<ProductFeedback[]> {
  return request<ProductFeedback[]>(`/api/v1/products/${id}/feedbacks`)
}

export function createProduct(input: ProductInput): Promise<Product> {
  return request<Product>('/api/v1/products', {
    method: 'POST',
    headers: adminAuthHeaders(true),
    body: JSON.stringify(input),
  })
}

export function updateProduct(
  id: number,
  input: ProductInput,
): Promise<Product> {
  return request<Product>(`/api/v1/products/${id}`, {
    method: 'PATCH',
    headers: adminAuthHeaders(true),
    body: JSON.stringify(input),
  })
}

export function deleteProduct(id: number): Promise<{ id: number }> {
  return request<{ id: number }>(`/api/v1/products/${id}`, {
    method: 'DELETE',
    headers: adminAuthHeaders(),
  })
}

export async function uploadProductImage(file: File): Promise<string> {
  const form = new FormData()
  form.set('file', file)

  const data = await request<{ image_url: string }>(
    '/api/v1/uploads/product-image',
    {
      method: 'POST',
      headers: adminAuthHeaders(),
      body: form,
    },
  )
  return data.image_url
}
