import { useCallback, useEffect, useState } from 'react'

import { fetchProducts } from './api'
import type { Product } from './types'

let productCache: Product[] = []
type CacheListener = (products: Product[]) => void
const listeners = new Set<CacheListener>()

function updateCache(products: Product[]): void {
  productCache = products
  for (const listener of listeners) listener(products)
}

export interface ProductsState {
  products: Product[]
  ready: boolean
  error: Error | null
  refresh: () => Promise<Product[]>
}

export function useProducts(): ProductsState {
  const [state, setState] = useState<{
    products: Product[]
    ready: boolean
    error: Error | null
  }>({
    products: productCache,
    ready: false,
    error: null,
  })

  const refresh = useCallback(async () => {
    try {
      const products = await fetchProducts()
      updateCache(products)
      setState({ products, ready: true, error: null })
      return products
    } catch (error) {
      const nextError =
        error instanceof Error
          ? error
          : new Error('Gagal mengambil data produk.')
      setState({ products: [], ready: true, error: nextError })
      throw nextError
    }
  }, [])

  useEffect(() => {
    let active = true
    const syncFromCache = (products: Product[]) => {
      if (active) setState({ products, ready: true, error: null })
    }
    listeners.add(syncFromCache)

    fetchProducts()
      .then((products) => {
        if (!active) return
        updateCache(products)
        setState({ products, ready: true, error: null })
      })
      .catch((error: unknown) => {
        if (!active) return
        setState({
          products: [],
          ready: true,
          error:
            error instanceof Error
              ? error
              : new Error('Gagal mengambil data produk.'),
        })
      })

    return () => {
      active = false
      listeners.delete(syncFromCache)
    }
  }, [])

  return { ...state, refresh }
}
