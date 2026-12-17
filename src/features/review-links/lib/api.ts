import { createReviewLinkFn, listReviewLinksFn } from './server'
import type { ReviewLinkServerResult } from './server'
import { ReviewLinkApiError } from './types'
import type { CreateReviewLinkInput, ReviewLink } from './types'

function withOrigin(link: ReviewLink): ReviewLink {
  if (typeof window === 'undefined' || !link.magic_url.startsWith('/')) {
    return link
  }
  return {
    ...link,
    magic_url: `${window.location.origin}${link.magic_url}`,
  }
}

function unwrap<T>(result: ReviewLinkServerResult<T>): T {
  if (!result.ok) {
    throw new ReviewLinkApiError(result.status, result.code, result.message)
  }
  return result.data
}

export async function listReviewLinks(): Promise<ReviewLink[]> {
  try {
    const links = unwrap(await listReviewLinksFn())
    return links.map(withOrigin)
  } catch (error) {
    throw ReviewLinkApiError.from(error, 'Daftar link ulasan gagal dimuat.')
  }
}

export async function generateReviewLink(
  input: CreateReviewLinkInput,
): Promise<ReviewLink> {
  try {
    return withOrigin(unwrap(await createReviewLinkFn({ data: input })))
  } catch (error) {
    throw ReviewLinkApiError.from(error, 'Link ulasan gagal dibuat.')
  }
}
