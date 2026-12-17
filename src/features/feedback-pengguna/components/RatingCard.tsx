import StarRating from './StarRating'

interface RatingCriterion {
  id: string
  label: string
}

interface RatingCardProps {
  overallRating: number
  criteriaRatings: Record<string, number>
  onOverallRatingChange: (value: number) => void
  onCriterionRatingChange: (id: string, value: number) => void
}

export const RATING_CRITERIA: RatingCriterion[] = [
  { id: 'ease-of-use', label: 'Kemudahan penggunaan' },
  { id: 'features', label: 'Kelengkapan fitur & spesifikasi' },
  { id: 'performance', label: 'Performa produk' },
  { id: 'durability', label: 'Ketahanan dan kualitas' },
]

export default function RatingCard({
  overallRating,
  criteriaRatings,
  onOverallRatingChange,
  onCriterionRatingChange,
}: RatingCardProps) {
  return (
    <section
      className="w-full border border-[var(--line,#e5e7eb)] bg-white px-9 py-9 max-[640px]:px-5 max-[640px]:py-7"
      aria-labelledby="rating-card-title"
    >
      <div className="flex flex-col items-center pb-8 text-center">
        <h2
          id="rating-card-title"
          className="m-0 text-[15px] font-normal leading-[1.5] text-[var(--sea-ink,#1f2937)] sm:text-base"
        >
          Bagaimana penilaian Anda terhadap produk dan layanan kami?
        </h2>
        <div className="mt-4">
          <StarRating
            value={overallRating}
            onChange={onOverallRatingChange}
            label="Penilaian keseluruhan produk dan layanan"
            size={24}
            gapClassName="gap-4 max-[640px]:gap-3"
            strokeWidth={1.3}
          />
        </div>
      </div>

      <div className="divide-y divide-[#f1f3f5] border-t border-[#f1f3f5]">
        {RATING_CRITERIA.map((criterion) => (
          <div
            key={criterion.id}
            className="flex items-center justify-between gap-4 py-4 max-[520px]:flex-col max-[520px]:items-start max-[520px]:gap-2"
          >
            <span className="text-[13px] font-normal text-[var(--sea-ink,#374151)]">
              {criterion.label}
            </span>
            <StarRating
              value={criteriaRatings[criterion.id] ?? 0}
              onChange={(value) => onCriterionRatingChange(criterion.id, value)}
              label={`Penilaian ${criterion.label}`}
              size={15}
              gapClassName="gap-2.5"
              strokeWidth={1.35}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
