export interface RatingCriterion {
  id: RatingCriterionId
  label: string
}

export type RatingCriterionId =
  'ease-of-use' | 'features' | 'performance' | 'durability'

export type CriteriaRatings = Partial<Record<RatingCriterionId, number>>

export const RATING_CRITERIA: readonly RatingCriterion[] = [
  { id: 'ease-of-use', label: 'Kemudahan penggunaan' },
  { id: 'features', label: 'Kelengkapan fitur & spesifikasi' },
  { id: 'performance', label: 'Performa produk' },
  { id: 'durability', label: 'Ketahanan dan kualitas' },
] as const

const VALID_CRITERION_IDS = new Set<string>(
  RATING_CRITERIA.map((criterion) => criterion.id),
)

/**
 * Bobot penilaian keseluruhan di bagian atas form.
 * Saat ke-4 kriteria diisi, penilaian keseluruhan mendapat 50% bobot (4 dari 8)
 * dan masing-masing kriteria mendapat 12.5% (1 dari 8).
 */
export const OVERALL_RATING_WEIGHT = 4
export const CRITERION_RATING_WEIGHT = 1

export function isValidStarRating(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  )
}

export function validateCriteriaRatings(
  raw: unknown,
): { ok: true; data: CriteriaRatings } | { ok: false; message: string } {
  if (raw === undefined || raw === null) {
    return { ok: true, data: {} }
  }

  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      message: 'Format penilaian kriteria tidak valid.',
    }
  }

  const validated: CriteriaRatings = {}

  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue

    if (!VALID_CRITERION_IDS.has(key)) {
      return {
        ok: false,
        message: 'Kriteria penilaian tidak dikenali.',
      }
    }

    if (!isValidStarRating(value)) {
      return {
        ok: false,
        message: 'Penilaian bintang kriteria harus berupa angka 1 sampai 5.',
      }
    }

    validated[key as RatingCriterionId] = value
  }

  return { ok: true, data: validated }
}

/**
 * Menghitung rata-rata tertimbang dari penilaian keseluruhan (bobot lebih besar)
 * dan kriteria yang diisi, lalu membulatkan ke skala bintang 1-5 untuk disimpan di DB.
 */
export function calculateWeightedRating(
  overallRating: number,
  criteriaRatings?: CriteriaRatings,
): number {
  let weightedSum = overallRating * OVERALL_RATING_WEIGHT
  let totalWeight = OVERALL_RATING_WEIGHT

  if (criteriaRatings) {
    for (const criterion of RATING_CRITERIA) {
      const value = criteriaRatings[criterion.id]
      if (isValidStarRating(value)) {
        weightedSum += value * CRITERION_RATING_WEIGHT
        totalWeight += CRITERION_RATING_WEIGHT
      }
    }
  }

  const rounded = Math.round(weightedSum / totalWeight)
  return Math.max(1, Math.min(5, rounded))
}
