import type { Product } from '@/features/products/lib/types'
import { formatRupiah } from '@/features/product-detail/lib/format'

export const WHATSAPP_NUMBER = '6283830480648'
export const WHATSAPP_DISPLAY = '0838-3048-0648'

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

// Buka tab WhatsApp dengan pesan sudah terisi; pengunjung tetap kirim manual.
export function openWhatsApp(message: string): void {
  window.open(buildWhatsAppUrl(message), '_blank', 'noopener,noreferrer')
}

const CUSTOM_REQUEST_KEYWORDS =
  /jasa|servis|service|layanan|pre[\s-]?order|kustom|custom/i

export function isCustomRequestProduct(
  product: Pick<Product, 'name' | 'category'>,
): boolean {
  return CUSTOM_REQUEST_KEYWORDS.test(`${product.category} ${product.name}`)
}

function productPrice(price: number | null): string {
  return price === null ? 'Hubungi untuk informasi harga' : formatRupiah(price)
}

export function buildCustomRequestMessage(
  product: Pick<Product, 'name' | 'category'>,
): string {
  return [
    'Halo Mitra Mulia Teknik, saya mau request kustom produk berikut:',
    `Produk: ${product.name}`,
    `Kategori: ${product.category}`,
    'Spesifikasi/kebutuhan saya: [isi di sini]',
    'Apakah bisa dibuatkan? Mohon info proses, estimasi waktu, dan harganya. Terima kasih.',
  ].join('\n')
}

export function buildBuyMessage(product: Product): string {
  if (isCustomRequestProduct(product)) {
    return buildCustomRequestMessage(product)
  }

  return [
    'Halo Mitra Mulia Teknik, saya mau beli produk berikut:',
    `Produk: ${product.name}`,
    `Kategori: ${product.category}`,
    `Harga katalog: ${productPrice(product.price)}`,
    'Apakah tersedia? Mohon info harga penawaran dan detail produk. Terima kasih.',
  ].join('\n')
}

export function buildRentMessage(product: Product): string {
  return [
    'Halo Mitra Mulia Teknik, saya mau sewa produk berikut:',
    `Produk: ${product.name}`,
    `Kategori: ${product.category}`,
    'Apakah tersedia disewa? Mohon info harga sewa & durasi sewanya. Terima kasih.',
  ].join('\n')
}

export function buildProductServiceMessage(
  product: Pick<Product, 'name' | 'category'>,
): string {
  return [
    `Halo Mitra Mulia Teknik, saya mau tanya seputar produk ${product.name} (kategori: ${product.category}).`,
    'Apakah tersedia servis / pemeliharaan untuk produk ini? Mohon informasinya. Terima kasih.',
  ].join('\n')
}

export const SERVICE_PRE_ORDER_MESSAGE = [
  'Halo Mitra Mulia Teknik, saya mau request kustom / pre-order sparepart atau mesin industri.',
  'Spesifikasi yang saya butuhkan: [isi di sini]',
  'Mohon info proses dan estimasi harganya. Terima kasih.',
].join('\n')

export const SERVICE_MAINTENANCE_MESSAGE = [
  'Halo Mitra Mulia Teknik, saya mau service / pemeliharaan terkait [alat/peralatan industri saya].',
  'Mohon informasi jadwal & estimasi biayanya. Terima kasih.',
].join('\n')
