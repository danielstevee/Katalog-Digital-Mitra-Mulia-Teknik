import { ArrowUpRight } from 'lucide-react'

import { serviceItems } from '@/data/home'
import { trackWhatsAppClick } from '@/lib/track'
import { buildWhatsAppUrl } from '@/lib/whatsapp'

export default function ServiceShowcase() {
  return (
    <section
      id="layanan"
      className="pt-[72px] max-[900px]:pt-14"
      aria-labelledby="layanan-title"
    >
      <h2
        id="layanan-title"
        className="mb-7 mt-0 text-center text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.1] tracking-[-0.02em] text-[var(--sea-ink)]"
      >
        Jasa dan Layanan Kami
      </h2>

      <div className="stagger-list flex flex-col">
        {serviceItems.map((item) => (
          <article
            key={item.title}
            className={`group ml-[calc(50%-50vw)] grid min-h-[520px] w-screen bg-[var(--brand-blue)] max-[900px]:min-h-0 max-[900px]:grid-cols-1 ${
              item.reverse ? 'grid-cols-[1fr_1.6fr]' : 'grid-cols-[1.6fr_1fr]'
            }`}
          >
            <div
              className={`relative overflow-hidden max-[900px]:aspect-[1.6/1] ${
                item.reverse ? 'order-2 max-[900px]:order-none' : ''
              }`}
            >
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className="block h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-smooth)] group-hover:scale-[1.06] max-[900px]:absolute max-[900px]:inset-0"
              />
            </div>

            <div className="relative flex flex-col justify-center bg-[var(--brand-blue)] px-[min(max(var(--page-gutter),calc((100vw_-_var(--container-max))/2)),calc((100%_-_300px)/2))] py-14 pb-[120px] text-white max-[900px]:px-[var(--page-gutter)] max-[900px]:pb-28 max-[900px]:pt-9">
              <h3 className="mb-5 mt-0 text-[clamp(2rem,3vw,2.75rem)] font-normal leading-[1.15] tracking-[-0.01em]">
                {item.title}
              </h3>
              <p className="m-0 max-w-[520px] text-justify text-[15.5px] leading-[1.85]">
                {item.description}
              </p>

              <a
                className="absolute bottom-0 right-0 inline-flex items-center gap-6 text-white no-underline hover:text-white max-[900px]:gap-4"
                href={buildWhatsAppUrl(item.waMessage)}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackWhatsAppClick('service_cta')}
              >
                <span className="text-[15px] font-semibold">Hubungi Kami</span>
                <span className="inline-flex h-[84px] w-[84px] items-center justify-center bg-white text-[var(--brand-blue)] transition-colors hover:bg-[var(--brand-blue-hover)] hover:text-white max-[900px]:h-16 max-[900px]:w-16">
                  <ArrowUpRight
                    size={34}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="transition-transform duration-300 ease-[var(--ease-expo)] group-hover:-translate-y-1 group-hover:translate-x-1"
                  />
                </span>
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
