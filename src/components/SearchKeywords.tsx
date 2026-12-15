import { searchKeywordRows } from '../data/home'

const keywordSizeClass: Record<'lg' | 'sm', string> = {
  lg: 'text-[clamp(20px,2.4vw,30px)]',
  sm: 'text-[clamp(14px,1.4vw,18px)]',
}

export default function SearchKeywords() {
  return (
    <section className="pt-16" aria-labelledby="search-keywords-title">
      <h2
        id="search-keywords-title"
        className="mb-7 mt-0 text-center text-[clamp(1.75rem,4vw,2.75rem)] font-normal leading-[1.15] text-[var(--sea-ink)] max-[820px]:text-[28px]"
      >
        Apa Yang Anda Cari?
      </h2>

      <div className="flex flex-col items-center gap-3.5">
        {searchKeywordRows.map((row, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            className="flex flex-wrap items-baseline justify-center gap-x-[clamp(16px,3.5vw,52px)] gap-y-2.5 max-[820px]:gap-x-5"
          >
            {row.map((keyword) => (
              <span
                key={keyword.label}
                className={`whitespace-nowrap font-normal text-[var(--sea-ink)] ${keywordSizeClass[keyword.size]}`}
              >
                {keyword.label}
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="relative ml-[calc(50%_-_50vw)] mt-3 w-[min(620px,100vw)]">
        <img
          src="/aset.png"
          alt="Komponen industri"
          className="block h-auto w-full"
        />
      </div>
    </section>
  )
}
