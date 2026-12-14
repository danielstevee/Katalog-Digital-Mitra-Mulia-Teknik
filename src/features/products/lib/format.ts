// Format tampilan untuk produk katalog.

/** Rupiah penuh, mis. "Rp 3.510.000". */
export function rupiah(value: number): string {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`
}

/** Ringkas harga besar: "Rp 888,5 jt" / "Rp 1,2 M". */
export function rupiahShort(value: number): string {
  if (value >= 1e9) {
    return `Rp${(value / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`
  }
  if (value >= 1e6) {
    return `Rp${(value / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  }
  return rupiah(value)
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

/** Tanggal pendek, mis. "12 Jun 2026". */
export function shortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`
}
