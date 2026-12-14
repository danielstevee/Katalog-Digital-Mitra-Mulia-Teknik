/** True when a catalogue category represents a service rather than a product. */
export function isServiceCategory(category: string): boolean {
  return /\b(jasa|layanan|service|services)\b|pemeliharaan|perbaikan/i.test(
    category,
  )
}
