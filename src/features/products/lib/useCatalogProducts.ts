import { useCallback, useMemo } from 'react'

import { useProducts } from './store'

const PRODUCT_IMAGE = '/PREFILTER AFTERFILTER ECOAIR-Photoroom 1.png'

export type CatalogProduct = {
  id: number
  name: string
  category: string
  description: string
  imageUrl: string
}

/**
 * Sumber data katalog beranda dan pencarian adalah tabel products PostgreSQL
 * melalui GET /api/v1/products. Tidak lagi menggabungkan recommendations.json.
 */
export function useCatalogProducts(): {
  products: CatalogProduct[]
  isLoading: boolean
  error: Error | null
  retry: () => void
} {
  const {
    products: databaseProducts,
    ready,
    error,
    refresh,
  } = useProducts()

  const products = useMemo<CatalogProduct[]>(
    () =>
      databaseProducts.map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category,
        description: product.description,
        imageUrl: product.image_url || PRODUCT_IMAGE,
      })),
    [databaseProducts],
  )

  const retry = useCallback(() => {
    void refresh().catch(() => undefined)
  }, [refresh])

  return {
    products,
    isLoading: !ready && !error,
    error,
    retry,
  }
}
