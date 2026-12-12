export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function toProductTitle(name: string): string {
  return name
    .toLocaleLowerCase('id-ID')
    .replace(/(^|\s)\S/g, (letter) => letter.toLocaleUpperCase('id-ID'))
}
