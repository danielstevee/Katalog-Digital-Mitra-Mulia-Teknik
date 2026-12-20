import { useState } from 'react'
import { whyUsItems } from '@/data/home'

export default function WhyChooseUs() {
  const [activeIndex, setActiveIndex] = useState(0)

  return (
    <section className="pt-16" aria-labelledby="why-us-title">
      <h2
        id="why-us-title"
        className="mb-8 mt-0 text-[clamp(1.75rem,3vw,2.25rem)] font-normal leading-[1.2] tracking-[-0.02em] text-[var(--sea-ink)] max-[820px]:text-[28px]"
      >
        Mengapa Memilih Mitra Mulia Teknik?
      </h2>

      <div className="stagger-list flex flex-col">
        {whyUsItems.map((item, index) => {
          const isActive = index === activeIndex

          return (
            <div
              key={item.number}
              className="grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] items-stretch gap-10 max-[820px]:grid-cols-1 max-[820px]:gap-4"
            >
              <div
                className={`relative w-full overflow-hidden ${
                  isActive
                    ? 'bg-[#eef2f7]'
                    : 'bg-transparent max-[820px]:hidden'
                }`}
              >
                {isActive && (
                  <img
                    className="slide-enter absolute inset-0 block h-full w-full object-cover"
                    src={item.image}
                    alt={item.title}
                  />
                )}
              </div>

              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveIndex(index)}
                className={`btn-sweep block w-full cursor-pointer border-0 border-b border-b-[var(--line)] px-[26px] py-[22px] text-left font-[inherit] transition-colors max-[820px]:px-5 max-[820px]:py-[18px] ${
                  index === 0 ? 'border-t border-t-[var(--line)]' : ''
                } ${
                  isActive
                    ? 'border-b-transparent bg-[var(--brand-blue)] text-white'
                    : 'bg-transparent text-[var(--sea-ink)] hover:bg-[#d9d9d9]'
                }`}
              >
                <span className="block text-[40px] font-normal leading-[1.1] tracking-[-0.02em] max-[820px]:text-[32px]">
                  {item.number}
                </span>
                <span className="mt-2.5 block text-lg font-medium">
                  {item.title}
                </span>
                <span
                  className={`mt-2 block text-justify text-sm leading-[1.75] transition-colors ${
                    isActive ? 'text-white/90' : 'text-[var(--sea-ink-soft)]'
                  }`}
                >
                  {item.description}
                </span>
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
