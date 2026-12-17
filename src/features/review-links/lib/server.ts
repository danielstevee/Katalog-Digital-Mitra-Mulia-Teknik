import { createServerFn } from '@tanstack/react-start'

import type { ReviewLinkServerResult } from '@/server/review-links'
import type {
  CreateReviewLinkInput,
  PublicReviewLink,
  ReviewLink,
  SubmitReviewInput,
  SubmittedReview,
} from './types'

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

export const getPublicReviewLinkFn = createServerFn({ method: 'GET' })
  .validator((token: string) => token)
  .handler(
    async ({ data: token }): Promise<ReviewLinkServerResult<PublicReviewLink>> => {
      const { getPublicReviewLinkFromDb } = await import('@/server/review-links')
      return getPublicReviewLinkFromDb(token)
    },
  )

export const submitReviewByTokenFn = createServerFn({ method: 'POST' })
  .validator((data: SubmitReviewInput) => data)
  .handler(
    async ({ data }): Promise<ReviewLinkServerResult<SubmittedReview>> => {
      const { submitReviewByTokenInDb } = await import('@/server/review-links')
      return submitReviewByTokenInDb(data)
    },
  )
