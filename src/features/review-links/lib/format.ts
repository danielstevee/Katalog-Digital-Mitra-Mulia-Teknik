// Format tampilan untuk Magic Link Review.

const BULAN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

/** Tanggal pendek, mis. "12 Jun 2026". */
export function shortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`
}

/** Tanggal + jam lokal, mis. "12 Jun 2026, 14.30". */
export function dateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const jam = `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`
  return `${shortDate(iso)}, ${jam} WIB`
}

/** Potongan token untuk ditampilkan ringkas, mis. "demo-active-7f3a…" */
export function shortToken(token: string): string {
  return token.length > 16 ? `${token.slice(0, 16)}…` : token
}
