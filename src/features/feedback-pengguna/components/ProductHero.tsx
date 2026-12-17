interface ProductHeroProps {
  productName: string
  productImageSrc?: string
  companyName: string
}

export default function ProductHero({
  productName,
  productImageSrc,
  companyName,
}: ProductHeroProps) {
  return (
    <section className="grid w-full grid-cols-1 items-center gap-8 pb-8 pt-12 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:gap-10 md:pb-8 md:pt-10">
      <div>
        <h1 className="m-0 text-[clamp(1.65rem,3vw,2.2rem)] font-normal leading-[1.25] tracking-[-0.015em] text-[var(--sea-ink,#111827)]">
          Bagaimana Pengalaman Anda dengan {productName}?
        </h1>
        <p className="mb-0 mt-4 max-w-[440px] text-[12.5px] leading-[1.6] text-[var(--sea-ink-soft,#4b5563)] sm:text-[13px]">
          Ceritakan kepuasan Anda terkait kualitas {productName} dan layanan{' '}
          {companyName} agar kami dapat melayani lebih baik lagi.
        </p>
      </div>

      <div className="flex justify-center md:justify-end">
        {productImageSrc ? (
          <img
            src={productImageSrc}
            alt={`Foto produk ${productName}`}
            className="h-[260px] w-auto max-w-full object-contain sm:h-[300px]"
          />
        ) : (
          <div className="flex h-[240px] w-[200px] items-center justify-center border border-dashed border-[var(--line,#d1d5db)] bg-[#f8fafc] px-4 text-center text-xs text-[#9ca3af] sm:h-[280px] sm:w-[220px]">
            Masukkan gambar produk via prop productImageSrc
          </div>
        )}
      </div>
    </section>
  )
}
