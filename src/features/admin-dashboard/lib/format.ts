export const pct = (v: number, d = 0) =>
  `${(v * 100).toLocaleString('id-ID', { maximumFractionDigits: d })}%`

export const num = (v: number) => v.toLocaleString('id-ID')

export const dec = (v: number, d = 1) =>
  v.toLocaleString('id-ID', { maximumFractionDigits: d })

export function rupiah(v: number) {
  if (v >= 1e9) {
    return `Rp${(v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`
  }
  if (v >= 1e6) {
    return `Rp${(v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 0 })} jt`
  }
  return `Rp${num(Math.round(v))}`
}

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

export function monthLabel(ym: string) {
  const [y, m] = ym.split('-')
  return `${BULAN[Number(m) - 1]} ${y.slice(2)}`
}

export interface RiskLevel {
  label: string
  color: string
  text: string
}

export function riskLevel(p: number, threshold: number): RiskLevel {
  if (p >= Math.max(threshold, 0.35)) {
    return { label: 'Tinggi', color: 'bg-critical', text: 'text-critical' }
  }
  if (p >= threshold) {
    return { label: 'Sedang', color: 'bg-serious', text: 'text-serious' }
  }
  return { label: 'Rendah', color: 'bg-good', text: 'text-good' }
}
