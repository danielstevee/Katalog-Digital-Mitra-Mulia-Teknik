import { useMemo } from 'react'

import type { RecommendationsData } from '@/features/admin-dashboard/lib/types'
import { useJson } from '@/features/admin-dashboard/lib/useJson'
import { useProducts } from './store'

const PRODUCT_IMAGE = '/PREFILTER AFTERFILTER ECOAIR-Photoroom 1.png'

export type CatalogProduct = {
  id: number
  name: string
  subcategory: string
  description: string
  imageUrl: string
}

export function useCatalogProducts(): {
  products: CatalogProduct[]
  isLoading: boolean
} {
  const { status, data } = useJson<RecommendationsData>('recommendations.json')
  const { products: storedProducts, ready: storeReady } = useProducts()

  const products = useMemo<CatalogProduct[]>(() => {
    const fromJson: CatalogProduct[] = (data?.products ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      subcategory: item.subcategory,
      description: item.description,
      imageUrl: PRODUCT_IMAGE,
    }))

    const knownIds = new Set(fromJson.map((item) => item.id))
    const fromStore: CatalogProduct[] = storeReady
      ? storedProducts
          .filter(
            (item) => item.status === 'published' && !knownIds.has(item.id),
          )
          .map((item) => ({
            id: item.id,
            name: item.name,
            subcategory: item.specifications['Subkategori'] ?? item.category,
            description: item.description,
            imageUrl: item.image_url ?? PRODUCT_IMAGE,
          }))
      : []

    return [...fromJson, ...fromStore]
  }, [data, storeReady, storedProducts])

  return { products, isLoading: status === 'loading' && !storeReady }
}
