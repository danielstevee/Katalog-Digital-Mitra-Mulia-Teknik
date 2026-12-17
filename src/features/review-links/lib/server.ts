import { createServerFn } from '@tanstack/react-start'

import type { ReviewLinkServerResult } from '@/server/review-links'
import type { CreateReviewLinkInput, ReviewLink } from './types'

export type { ReviewLinkServerResult }

export const listReviewLinksFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ReviewLinkServerResult<ReviewLink[]>> => {
    const { listReviewLinksFromDb } = await import('@/server/review-links')
    return listReviewLinksFromDb()
  },
)

export const createReviewLinkFn = createServerFn({ method: 'POST' })
  .validator((data: CreateReviewLinkInput) => data)
  .handler(async ({ data }): Promise<ReviewLinkServerResult<ReviewLink>> => {
    const { createReviewLinkInDb } = await import('@/server/review-links')
    return createReviewLinkInDb(data)
  })
