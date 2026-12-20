import type { FormEvent } from 'react'

interface ReviewFormCardProps {
  review: string
  errorMessage: string
  successMessage: string
  isSubmitting: boolean
  onReviewChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export default function ReviewFormCard({
  review,
  errorMessage,
  successMessage,
  isSubmitting,
  onReviewChange,
  onSubmit,
}: ReviewFormCardProps) {
  return (
    <section
      className="w-full border border-[var(--line,#e5e7eb)] bg-white"
      aria-labelledby="review-form-title"
    >
      <div className="bg-[var(--brand-blue,#0047b3)] px-9 py-7 max-[640px]:px-5">
        <h2
          id="review-form-title"
          className="m-0 text-[20px] font-normal leading-[1.25] text-white sm:text-[21px]"
        >
          Tambah Ulasan
        </h2>
      </div>

      <form
        onSubmit={onSubmit}
        className="px-9 pb-9 pt-7 max-[640px]:px-5 max-[640px]:pb-7"
      >
        <div>
          <label
            htmlFor="feedback-review"
            className="block text-[13px] font-normal text-[var(--sea-ink,#374151)]"
          >
            Tulis ulasan
            <span className="ml-1 text-[#f59e0b]" aria-hidden="true">
              *
            </span>
          </label>
          <textarea
            id="feedback-review"
            name="review"
            rows={4}
            required
            maxLength={2000}
            value={review}
            onChange={(event) => onReviewChange(event.target.value)}
            placeholder="Tulis di sini..."
            className="mt-2 min-h-[104px] w-full resize-y rounded-[4px] border border-[#d1d5db] bg-white px-3.5 py-2.5 text-[13px] leading-[1.6] text-[var(--sea-ink,#111827)] outline-none transition-colors placeholder:text-[#9ca3af] focus:border-[var(--brand-blue,#0047b3)]"
          />
        </div>

        {errorMessage && (
          <p className="mb-0 mt-3 text-xs text-[#dc2626]" role="alert">
            {errorMessage}
          </p>
        )}

        {successMessage && (
          <p className="mb-0 mt-3 text-xs text-[#15803d]" role="status">
            {successMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-sweep mt-5 w-full cursor-pointer border-0 bg-[var(--brand-blue,#0047b3)] px-5 py-3 text-[13px] font-normal text-white transition-colors hover:bg-[var(--brand-blue-hover,#00349a)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--brand-blue,#0047b3)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Mengirim...' : 'Kirim ulasan'}
        </button>
      </form>
    </section>
  )
}
