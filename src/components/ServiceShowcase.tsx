import { ArrowUpRight } from 'lucide-react'

import { serviceItems } from '../data/home'

export default function ServiceShowcase() {
  return (
    <section id="layanan" className="services" aria-labelledby="layanan-title">
      <h2 id="layanan-title" className="services-heading">
        Jasa dan Layanan Kami
      </h2>

      <div className="services-list">
        {serviceItems.map((item) => (
          <article
            key={item.title}
            className={`service-row${item.reverse ? ' is-reverse' : ''}`}
          >
            <div className="service-media">
              <img src={item.image} alt={item.title} loading="lazy" />
            </div>

            <div className="service-panel">
              <h3 className="service-title">{item.title}</h3>
              <p className="service-description">{item.description}</p>

              <a className="service-cta" href="/#kontak">
                <span>Hubungi Kami</span>
                <span className="service-cta-icon">
                  <ArrowUpRight
                    size={34}
                    strokeWidth={1.5}
                    aria-hidden="true"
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
