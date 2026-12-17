import { useCallback, useEffect, useRef, useState } from 'react'

import { listReviewLinks } from './api'
import { ReviewLinkApiError } from './types'
import type { ReviewLink } from './types'

export interface ReviewLinksState {
  links: ReviewLink[]
  /** false sebelum data pertama kali selesai dimuat. */
  ready: boolean
  error: string | null
  /** Muat ulang data dari database. */
  refresh: () => Promise<void>
}

export function useReviewLinks(): ReviewLinksState {
  const [state, setState] = useState<{
    links: ReviewLink[]
    ready: boolean
    error: string | null
  }>({ links: [], ready: false, error: null })
  const sequenceRef = useRef(0)

  const refresh = useCallback(async () => {
    const sequence = ++sequenceRef.current
    try {
      const links = await listReviewLinks()
      if (sequence === sequenceRef.current) {
        setState({ links, ready: true, error: null })
      }
    } catch (error) {
      if (sequence === sequenceRef.current) {
        const apiError = ReviewLinkApiError.from(
          error,
          'Daftar link gagal dimuat.',
        )
        setState({ links: [], ready: true, error: apiError.message })
      }
    }
  }, [])

  useEffect(() => {
    void refresh()

    const onFocus = () => {
      void refresh()
    }
    // Perbarui status expiry secara berkala tanpa reload halaman.
    const timer = window.setInterval(() => {
      void refresh()
    }, 30_000)

    window.addEventListener('focus', onFocus)

    return () => {
      sequenceRef.current += 1
      window.removeEventListener('focus', onFocus)
      window.clearInterval(timer)
    }
  }, [refresh])

  return { ...state, refresh }
}
