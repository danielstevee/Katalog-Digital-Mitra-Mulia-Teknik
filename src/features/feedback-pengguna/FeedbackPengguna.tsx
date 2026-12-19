import { useState } from 'react'
import type { FormEvent } from 'react'

import FeedbackBanner from './components/FeedbackBanner'
import ProductHero from './components/ProductHero'
import RatingCard from './components/RatingCard'
import ReviewFormCard from './components/ReviewFormCard'
import { calculateWeightedRating } from './lib/rating'
import type { CriteriaRatings, RatingCriterionId } from './lib/rating'

export interface FeedbackSubmission {
  productName: string
  overallRating: number
  criteriaRatings: CriteriaRatings
  finalRating: number
  review: string
}

interface FeedbackPageProps {
  productName?: string
  productImageSrc?: string
  companyName?: string
  customerName?: string
  orderRef?: string
  onSubmitFeedback?: (payload: FeedbackSubmission) => void | Promise<void>
}

export default function FeedbackPengguna({
  productName = '[Nama Produk]',
  productImageSrc,
  companyName = 'Mitra Mulia Teknik',
  customerName,
  orderRef,
  onSubmitFeedback,
}: FeedbackPageProps) {
  const [overallRating, setOverallRating] = useState(0)
  const [criteriaRatings, setCriteriaRatings] = useState<CriteriaRatings>({})
  const [review, setReview] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleOverallRatingChange = (value: number) => {
    setOverallRating(value)
    setErrorMessage('')
  }

  const handleCriterionRatingChange = (
    id: RatingCriterionId,
    value: number,
  ) => {
    setCriteriaRatings((prev) => ({ ...prev, [id]: value }))
    setErrorMessage('')
  }

  const handleReviewChange = (value: string) => {
    setReview(value)
    setErrorMessage('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    setErrorMessage('')
    setSuccessMessage('')

    const trimmedReview = review.trim()
    if (overallRating === 0) {
      setErrorMessage(
        'Mohon pilih penilaian bintang keseluruhan terlebih dahulu.',
      )
      return
    }
    if (!trimmedReview) {
      setErrorMessage('Mohon tulis ulasan Anda terlebih dahulu.')
      return
    }

    try {
      setIsSubmitting(true)
      const finalRating = calculateWeightedRating(
        overallRating,
        criteriaRatings,
      )
      await onSubmitFeedback?.({
        productName,
        overallRating,
        criteriaRatings,
        finalRating,
        review: trimmedReview,
      })
      setSuccessMessage('Terima kasih, ulasan Anda berhasil dikirim.')
      setOverallRating(0)
      setCriteriaRatings({})
      setReview('')
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : 'Gagal mengirim ulasan. Silakan coba lagi.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-white text-[var(--sea-ink,#111827)]">
      <FeedbackBanner />

      <main className="mmt-container pb-16 max-[640px]:pb-12">
        <ProductHero
          productName={productName}
          productImageSrc={productImageSrc}
          companyName={companyName}
          customerName={customerName}
          orderRef={orderRef}
        />

        <div className="flex flex-col gap-9">
          <RatingCard
            overallRating={overallRating}
            criteriaRatings={criteriaRatings}
            onOverallRatingChange={handleOverallRatingChange}
            onCriterionRatingChange={handleCriterionRatingChange}
          />

          <ReviewFormCard
            review={review}
            errorMessage={errorMessage}
            successMessage={successMessage}
            isSubmitting={isSubmitting}
            onReviewChange={handleReviewChange}
            onSubmit={handleSubmit}
          />
        </div>
      </main>
    </div>
  )
}
