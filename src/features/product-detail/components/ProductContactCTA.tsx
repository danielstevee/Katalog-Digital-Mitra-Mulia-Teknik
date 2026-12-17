import { ArrowUpRight } from 'lucide-react'

interface ProductContactCTAProps {
  productName: string
  onContact: () => void
}

export default function ProductContactCTA({
  productName,
  onContact,
}: ProductContactCTAProps) {
  return (
    <section className="my-8 flex flex-col items-start justify-between gap-6 border border-[#E5E7EB] border-l-[6px] border-l-[#0142BC] bg-white px-6 py-7 sm:flex-row sm:items-center sm:px-8">
      <div>
        <h2 className="max-w-2xl text-xl leading-relaxed font-medium text-[#17191D] sm:text-2xl">
          Butuh jasa servis &amp; pemasangan{' '}
          <span className="font-semibold text-[#0142BC]">{productName}</span>{' '}
          yang handal?
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#5F6368]">
          Hubungi tim ahli kami untuk kebutuhan servis dan pemasangan
          industrimu sekarang!
        </p>
      </div>
      <button
        type="button"
        onClick={onContact}
        className="inline-flex shrink-0 items-center gap-2 rounded-sm bg-[#0142BC] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#003495] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0142BC]"
      >
        Hubungi Kami
        <ArrowUpRight aria-hidden="true" size={16} />
      </button>
    </section>
  )
}
