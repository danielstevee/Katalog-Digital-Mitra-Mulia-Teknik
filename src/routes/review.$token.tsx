import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { CheckCircle2, Clock, Link2Off, Star } from 'lucide-react'

import FeedbackPengguna from '@/features/feedback-pengguna/FeedbackPengguna'
import type { FeedbackSubmission } from '@/features/feedback-pengguna/FeedbackPengguna'
import FeedbackBanner from '@/features/feedback-pengguna/components/FeedbackBanner'
import {
  getPublicReviewLink,
  submitReviewByToken,
} from '@/features/review-links/lib/api'
import {
  FEEDBACK_CATEGORY_LABEL,
  ReviewLinkApiError,
} from '@/features/review-links/lib/types'
import type {
  PublicReviewLink,
  SubmittedReview,
} from '@/features/review-links/lib/types'

export const Route = createFileRoute('/review/$token')({
  component: ReviewMagicLinkRoute,
  head: () => ({
    meta: [
      { title: 'Ulasan Pelanggan - CV. Mitra Mulia Teknik' },
      {
        name: 'description',
        content:
          'Bagikan pengalaman Anda menggunakan produk dan layanan CV. Mitra Mulia Teknik.',
      },
    ],
  }),
})

type RouteState =
  | { status: 'loading' }
  | { status: 'ready'; invite: PublicReviewLink }
  | { status: 'submitted'; invite: PublicReviewLink; review: SubmittedReview }
  | { status: 'error'; error: ReviewLinkApiError }

function getErrorCopy(error: ReviewLinkApiError): {
  title: string
  description: string
  kind: 'used' | 'expired' | 'invalid'
} {
  if (error.code === 'REVIEW_LINK_USED') {
    return {
      title: 'Ulasan sudah dikirim',
      description:
        'Link ulasan ini sudah pernah digunakan sebelumnya. Terima kasih atas partisipasi Anda.',
      kind: 'used',
    }
  }
  if (error.code === 'REVIEW_LINK_EXPIRED') {
    return {
      title: 'Link ulasan sudah kedaluwarsa',
      description:
        'Masa berlaku link ulasan ini telah berakhir. Silakan hubungi tim Mitra Mulia Teknik jika Anda membutuhkan link baru.',
      kind: 'expired',
    }
  }
  if (error.code === 'REVIEW_LINK_NOT_FOUND') {
    return {
      title: 'Link ulasan tidak ditemukan',
      description:
        'Tautan yang Anda buka tidak valid atau sudah tidak tersedia. Pastikan Anda membuka tautan lengkap yang dikirimkan.',
      kind: 'invalid',
    }
  }
  return {
    title: 'Halaman ulasan belum dapat dimuat',
    description:
      error.message ||
      'Terjadi kendala saat memuat data ulasan. Silakan muat ulang halaman ini.',
    kind: 'invalid',
  }
}

function ReviewMagicLinkRoute() {
  const { token } = Route.useParams()
  const [state, setState] = useState<RouteState>({ status: 'loading' })

  useEffect(() => {
    let active = true
    setState({ status: 'loading' })

    async function loadInvite() {
      try {
        const invite = await getPublicReviewLink(token)
        if (active) {
          setState({ status: 'ready', invite })
        }
      } catch (error) {
        if (!active) return
        setState({
          status: 'error',
          error: ReviewLinkApiError.from(
            error,
            'Gagal memuat halaman ulasan. Silakan coba lagi.',
          ),
        })
      }
    }

    void loadInvite()

    return () => {
      active = false
    }
  }, [token])

  if (state.status === 'loading') {
    return (
      <div className="min-h-screen bg-white text-[var(--sea-ink,#111827)]">
        <FeedbackBanner />
        <main className="mmt-container pb-16 pt-12 max-[640px]:pb-12">
          <div className="animate-pulse space-y-8">
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
              <div className="space-y-4">
                <div className="h-4 w-48 rounded bg-[#e8ecf2]" />
                <div className="h-9 max-w-md rounded bg-[#e8ecf2]" />
                <div className="h-12 max-w-sm rounded bg-[#f1f4f8]" />
              </div>
              <div className="flex justify-center md:justify-end">
                <div className="h-[240px] w-[220px] rounded bg-[#f1f4f8]" />
              </div>
            </div>
            <div className="h-72 w-full rounded border border-[#e5e7eb] bg-[#f8fafc]" />
          </div>
        </main>
      </div>
    )
  }

  if (state.status === 'error') {
    const copy = getErrorCopy(state.error)
    const Icon =
      copy.kind === 'used'
        ? CheckCircle2
        : copy.kind === 'expired'
          ? Clock
          : Link2Off

    return (
      <div className="min-h-screen bg-white text-[var(--sea-ink,#111827)]">
        <FeedbackBanner />
        <main className="mmt-container flex min-h-[60vh] items-center justify-center py-16">
          <section className="w-full max-w-lg border border-[var(--line,#e5e7eb)] bg-white px-8 py-10 text-center max-[640px]:px-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#eff4ff] text-[var(--brand-blue,#0047b3)]">
              <Icon size={24} aria-hidden="true" />
            </div>
            <h1 className="mt-5 text-xl font-medium text-[var(--sea-ink,#111827)]">
              {copy.title}
            </h1>
            <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[var(--sea-ink-soft,#4b5563)]">
              {copy.description}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/"
                className="btn-sweep inline-flex items-center justify-center bg-[var(--brand-blue,#0047b3)] px-5 py-2.5 text-[13px] font-medium text-white no-underline transition-colors hover:bg-[var(--brand-blue-hover,#00349a)]"
              >
                Kembali ke Beranda
              </Link>
            </div>
          </section>
        </main>
      </div>
    )
  }

  if (state.status === 'submitted') {
    const { invite, review } = state
    return (
      <div className="min-h-screen bg-white text-[var(--sea-ink,#111827)]">
        <FeedbackBanner />
        <main className="mmt-container flex min-h-[60vh] items-center justify-center py-16">
          <section className="w-full max-w-lg border border-[var(--line,#e5e7eb)] bg-white px-8 py-10 text-center max-[640px]:px-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center bg-[#ecfdf3] text-[#15803d]">
              <CheckCircle2 size={24} aria-hidden="true" />
            </div>
            <h1 className="mt-5 text-xl font-medium text-[var(--sea-ink,#111827)]">
              Terima kasih, {review.customer_name}!
            </h1>
            <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[var(--sea-ink-soft,#4b5563)]">
              Ulasan Anda untuk{' '}
              <strong className="font-medium text-[var(--sea-ink,#111827)]">
                {invite.product.name}
              </strong>{' '}
              ({FEEDBACK_CATEGORY_LABEL[invite.category]} · {review.order_ref})
              telah kami terima.
            </p>
            <div
              className="mt-5 inline-flex items-center gap-1.5 border border-[var(--line,#e5e7eb)] bg-[#f8fafc] px-4 py-1.5"
              aria-label={`Rating ${review.rating} dari 5 bintang`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={16}
                  className={
                    star <= review.rating
                      ? 'fill-[#f59e0b] text-[#f59e0b]'
                      : 'text-[#d1d5db]'
                  }
                  aria-hidden="true"
                />
              ))}
            </div>
            <div className="mt-7">
              <Link
                to="/"
                className="btn-sweep inline-flex items-center justify-center bg-[var(--brand-blue,#0047b3)] px-5 py-2.5 text-[13px] font-medium text-white no-underline transition-colors hover:bg-[var(--brand-blue-hover,#00349a)]"
              >
                Lihat Katalog Produk
              </Link>
            </div>
          </section>
        </main>
      </div>
    )
  }

  const { invite } = state

  const handleSubmitFeedback = async (payload: FeedbackSubmission) => {
    try {
      const review = await submitReviewByToken({
        token,
        rating: payload.overallRating,
        criteria_ratings: payload.criteriaRatings,
        comment: payload.review,
      })
      setState({ status: 'submitted', invite, review })
    } catch (error) {
      const apiError = ReviewLinkApiError.from(
        error,
        'Gagal mengirim ulasan. Silakan coba lagi.',
      )
      if (
        apiError.code === 'REVIEW_LINK_USED' ||
        apiError.code === 'REVIEW_LINK_EXPIRED' ||
        apiError.code === 'REVIEW_LINK_NOT_FOUND'
      ) {
        setState({ status: 'error', error: apiError })
        return
      }
      throw apiError
    }
  }

  return (
    <FeedbackPengguna
      productName={invite.product.name}
      productImageSrc={invite.product.image_url ?? undefined}
      customerName={invite.customer_name}
      orderRef={invite.order_ref}
      onSubmitFeedback={handleSubmitFeedback}
    />
  )
}
