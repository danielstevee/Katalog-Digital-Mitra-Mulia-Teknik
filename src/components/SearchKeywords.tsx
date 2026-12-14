import { searchKeywordRows } from '../data/home'

export default function SearchKeywords() {
  return (
    <section
      className="search-keywords"
      aria-labelledby="search-keywords-title"
    >
      <h2 id="search-keywords-title" className="search-keywords-heading">
        Apa Yang Anda Cari?
      </h2>

      <div className="search-keyword-rows">
        {searchKeywordRows.map((row, rowIndex) => (
          <div className="search-keyword-row" key={`row-${rowIndex}`}>
            {row.map((keyword) => (
              <span
                key={keyword.label}
                className={`search-keyword search-keyword--${keyword.size}`}
              >
                {keyword.label}
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="search-keywords-media">
        <img src="/aset.png" alt="Komponen industri" />
      </div>
    </section>
  )
}
