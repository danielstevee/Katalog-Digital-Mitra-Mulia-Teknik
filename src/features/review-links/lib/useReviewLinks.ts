// Hook daftar Magic Link Review. Memulai dari state kosong lalu memuat
// dari mock API di client sehingga aman dipakai saat render server.

import { useCallback, useEffect, useRef, useState } from 'react'

import { listReviewLinks } from './api'
import { REVIEW_LINKS_STORAGE_KEY, subscribeReviewLinks } from './store'
import { ReviewLinkApiError } from './types'
import type { ReviewLink } from './types'

export interface ReviewLinksState {
  links: ReviewLink[]
  /** false selama render server / sebelum mock API selesai dibaca. */
  ready: boolean
  error: string | null
  /** Muat ulang data (mis. setelah generate link). */
  refresh: () => Promise<void>
}

function errorMessage(error: unknown): string {
  if (error instanceof ReviewLinkApiError || error instanceof Error) {
    return error.message
  }
  return 'Daftar link gagal dimuat.'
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
        setState({ links: [], ready: true, error: errorMessage(error) })
      }
    }
  }, [])

  useEffect(() => {
    void refresh()

    const unsubscribe = subscribeReviewLinks(() => {
      void refresh()
    })
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === REVIEW_LINKS_STORAGE_KEY) {
        void refresh()
      }
    }
    const onFocus = () => {
      void refresh()
    }
    // Perbarui status expiry tanpa perlu reload halaman.
    const timer = window.setInterval(() => {
      void refresh()
    }, 30_000)

    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', onFocus)

    return () => {
      sequenceRef.current += 1
      unsubscribe()
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', onFocus)
      window.clearInterval(timer)
    }
  }, [refresh])

  return { ...state, refresh }
}
