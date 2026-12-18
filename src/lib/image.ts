import type { SyntheticEvent } from 'react'

export const PRODUCT_IMAGE_FALLBACK =
  '/PREFILTER AFTERFILTER ECOAIR-Photoroom 1.png'

function applyProductImageFallback(element: HTMLImageElement) {
  if (element.dataset.imageFallback === 'true') return
  element.dataset.imageFallback = 'true'
  element.src = PRODUCT_IMAGE_FALLBACK
}

/**
 * Swap a broken product image with the local placeholder exactly once so an
 * unavailable remote URL never triggers an infinite error loop.
 */
export function handleProductImageError(
  event: SyntheticEvent<HTMLImageElement>,
) {
  applyProductImageFallback(event.currentTarget)
}

/**
 * SSR images can fail before hydration attaches the onError handler; this ref
 * catches that state as soon as React mounts the element.
 */
export function productImageRef(element: HTMLImageElement | null) {
  if (!element) return
  if (
    element.getAttribute('src') &&
    element.complete &&
    element.naturalWidth === 0
  ) {
    applyProductImageFallback(element)
  }
}
