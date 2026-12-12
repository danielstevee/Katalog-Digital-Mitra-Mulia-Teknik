interface ProductActionsProps {
  onAction: (action: 'buy' | 'rent') => void
}

export default function ProductActions({ onAction }: ProductActionsProps) {
  return (
    <div className="mt-7 flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => onAction('buy')}
        className="inline-flex min-w-36 items-center justify-center rounded-sm bg-[#0142BC] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#003495] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0142BC]"
      >
        Beli Produk
      </button>
      <button
        type="button"
        onClick={() => onAction('rent')}
        className="inline-flex min-w-36 items-center justify-center rounded-sm border border-[#D9D9D9] bg-white px-7 py-3 text-sm font-semibold text-[#202124] transition-colors hover:bg-[#D9D9D9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0142BC]"
      >
        Sewa Produk
      </button>
    </div>
  )
}
