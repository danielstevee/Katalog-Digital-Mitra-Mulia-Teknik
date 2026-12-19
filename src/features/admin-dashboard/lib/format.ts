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
