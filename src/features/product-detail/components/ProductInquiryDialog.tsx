import { useState } from 'react'
import { Check, Copy, ExternalLink, X } from 'lucide-react'
import type { Product } from '@/features/products/lib/types'
import { formatRupiah } from '@/features/product-detail/lib/format'
import { trackWhatsAppClick } from '@/lib/track'

export type InquiryIntent = 'buy' | 'rent' | 'contact'

interface ProductInquiryDialogProps {
  product: Product
  intent: InquiryIntent
  onClose: () => void
}

const INTENT_LABEL: Record<InquiryIntent, string> = {
  buy: 'pembelian',
  rent: 'penyewaan',
  contact: 'konsultasi',
}

function productPrice(price: number | null): string {
  return price === null ? 'Hubungi untuk informasi harga' : formatRupiah(price)
}

export default function ProductInquiryDialog({
  product,
  intent,
  onClose,
}: ProductInquiryDialogProps) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)
  const message = [
    `Halo Mitra Mulia Teknik, saya ingin bertanya mengenai ${INTENT_LABEL[intent]} produk berikut:`,
    `Nama produk: ${product.name}`,
    `ID produk: ${product.id}`,
    `Harga katalog: ${productPrice(product.price)}`,
    'Mohon informasi harga penawaran, ketersediaan, dan detail produk. Terima kasih.',
  ].join('\n')

  const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(
    /\D/g,
    '',
  )
  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
    : null

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      setCopyError(false)
    } catch {
      setCopied(false)
      setCopyError(true)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#101828]/55 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        aria-labelledby="product-inquiry-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl sm:p-7"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold tracking-[0.16em] text-[#0142BC] uppercase">
              Permintaan informasi
            </p>
            <h2
              id="product-inquiry-title"
              className="text-xl font-semibold text-[#17191D]"
            >{`Informasi ${INTENT_LABEL[intent]} produk`}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-full p-2 text-[#60656D] transition-colors hover:bg-[#F1F3F5] hover:text-[#17191D]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="mt-5 rounded-lg bg-[#F5F7FA] p-4">
          <p className="mb-1 text-xs text-[#68717D]">Produk yang dipilih</p>
          <p className="font-semibold text-[#20242A]">{product.name}</p>
          <p className="mt-1 text-sm text-[#5F6368]">
            Harga katalog: {productPrice(product.price)}
          </p>
        </div>

        <p className="mt-4 text-sm leading-6 text-[#5F6368]">
          {whatsappUrl
            ? 'Lanjutkan ke WhatsApp dengan pesan permintaan yang sudah disiapkan.'
            : 'Pesan permintaan sudah disiapkan. Salin pesan ini, lalu kirimkan melalui kanal kontak resmi perusahaan.'}
        </p>

        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackWhatsAppClick('product_inquiry', product.id)}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#0142BC] px-5 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#003495] hover:text-white"
          >
            Lanjutkan ke WhatsApp <ExternalLink size={16} />
          </a>
        ) : (
          <button
            type="button"
            onClick={copyMessage}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#0142BC] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#003495] hover:text-white"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Pesan berhasil disalin' : 'Salin pesan permintaan'}
          </button>
        )}

        {copyError && (
          <p role="alert" className="mt-3 text-xs text-red-600">
            Browser tidak mengizinkan penyalinan otomatis. Silakan salin pesan
            melalui cara manual atau konfigurasi nomor WhatsApp perusahaan.
          </p>
        )}
        {!whatsappUrl && (
          <p className="mt-3 text-xs leading-5 text-[#747B84]">
            Untuk mengaktifkan tombol WhatsApp langsung, isi{' '}
            <code className="rounded bg-[#F1F3F5] px-1.5 py-0.5">
              VITE_WHATSAPP_NUMBER
            </code>{' '}
            pada file environment dengan nomor WhatsApp Business berformat
            internasional tanpa tanda + atau spasi.
          </p>
        )}
      </section>
    </div>
  )
}
