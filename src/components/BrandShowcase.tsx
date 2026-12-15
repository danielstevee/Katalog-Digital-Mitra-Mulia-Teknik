export default function BrandShowcase() {
  return (
    <section
      id="merek"
      className="pt-[96px] max-[900px]:pt-16"
      aria-labelledby="merek-title"
    >
      <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] items-center gap-12 max-[900px]:grid-cols-1 max-[900px]:gap-7">
        <h2
          id="merek-title"
          className="m-0 text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.15] tracking-[-0.02em] text-[var(--sea-ink)]"
        >
          Merek Terpercaya yang Menjadi Bagian dari Solusi Kami
        </h2>

        <div>
          <img
            src="/merek.png"
            alt="Merek terpercaya yang bekerja sama dengan CV. Mitra Mulia Teknik"
            loading="lazy"
            className="block h-auto w-full"
          />
        </div>
      </div>
    </section>
  )
}
