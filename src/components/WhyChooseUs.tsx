import { useState } from 'react'
import { whyUsItems } from '../data/home'

export default function WhyChooseUs() {
  const [activeIndex, setActiveIndex] = useState(0)

  return (
    <section className="why-section" aria-labelledby="why-us-title">
      <h2 id="why-us-title" className="why-heading">
        Mengapa Memilih Mitra Mulia Teknik?
      </h2>

      <div className="why-layout">
        {whyUsItems.map((item, index) => {
          const isActive = index === activeIndex

          return (
            <div className="why-row" key={item.number}>
              <div className={`why-row-image${isActive ? '' : ' is-empty'}`}>
                {isActive && (
                  <img
                    className="why-image slide-enter"
                    src={item.image}
                    alt={item.title}
                  />
                )}
              </div>

              <button
                type="button"
                aria-pressed={isActive}
                className={`why-card${isActive ? ' is-active' : ''}`}
                onClick={() => setActiveIndex(index)}
              >
                <span className="why-card-number">{item.number}</span>
                <span className="why-card-title">{item.title}</span>
                <span className="why-card-description">{item.description}</span>
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
