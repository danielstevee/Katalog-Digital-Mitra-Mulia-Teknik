import { useState } from 'react'
import type { FormEvent } from 'react'
import { MessageCircle } from 'lucide-react'

import { contactInfo } from '@/data/home'
import { trackWhatsAppClick } from '@/lib/track'

interface ContactErrors {
  name?: string
  message?: string
}

export default function Contact() {
  const [errors, setErrors] = useState<ContactErrors>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const message = String(data.get('message') ?? '').trim()

    const nextErrors: ContactErrors = {}
    if (!name) nextErrors.name = 'Nama wajib diisi.'
    if (!message) nextErrors.message = 'Pesan wajib diisi.'

    setErrors(nextErrors)
    if (nextErrors.name || nextErrors.message) return

    const text = `Halo ${contactInfo.company},\n\nNama: ${name}\nPesan: ${message}`
    trackWhatsAppClick('contact')
    window.open(
      `${contactInfo.whatsappUrl}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <section
      id="kontak"
      className="pt-[72px] max-[900px]:pt-14"
      aria-labelledby="kontak-title"
    >
      <div className="mx-auto max-w-[560px] text-center">
        <h2
          id="kontak-title"
          className="mb-3 mt-0 text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.1] tracking-[-0.02em] text-[var(--sea-ink)] max-[820px]:text-[30px]"
        >
          Hubungi kami
        </h2>
        <p className="m-0 text-[15px] leading-[1.7] text-[var(--sea-ink)]/75">
          Butuh produk, layanan, atau konsultasi teknis? Tulis kebutuhan Anda,
          tim Mitra Mulia Teknik akan membalas lewat WhatsApp.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Kiri: Peta lokasi (pakai kartu bawaan Google Maps) */}
        <div className="relative min-h-[340px] overflow-hidden border border-[var(--line)] bg-white sm:min-h-[420px]">
          <iframe
            title={`Peta lokasi ${contactInfo.company}`}
            src={contactInfo.mapsEmbedUrl}
            className="absolute inset-0 h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>

        {/* Kanan: Card dengan header kotak biru & body form putih */}
        <div className="flex flex-col border border-[var(--line)] bg-white">
          <div className="bg-[var(--brand-blue)] px-7 py-6 text-white max-[560px]:px-6">
            <h3 className="m-0 text-[22px] font-normal leading-[1.25] tracking-[-0.01em] text-white">
              Kirim pesan langsung
            </h3>
            <p className="mb-0 mt-1.5 text-sm leading-[1.6] text-white/85">
              Pesan Anda akan otomatis terbuka di WhatsApp kami.
            </p>
          </div>

          <form
            className="flex flex-1 flex-col gap-5 p-7 max-[560px]:p-6"
            onSubmit={handleSubmit}
            noValidate
          >
            <div>
              <label
                htmlFor="contact-name"
                className="mb-2 block text-sm font-medium text-[var(--sea-ink)]"
              >
                Nama
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                required
                maxLength={100}
                placeholder="Tulis nama Anda"
                autoComplete="name"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={
                  errors.name ? 'contact-name-error' : undefined
                }
                onChange={() =>
                  setErrors((current) =>
                    current.name ? { ...current, name: undefined } : current,
                  )
                }
                className={`w-full border bg-[#f8fafc] px-4 py-3 text-[15px] text-[var(--sea-ink)] outline-none transition-colors placeholder:text-[#9aa1ab] focus:bg-white ${
                  errors.name
                    ? 'border-[#dc2626] focus:border-[#dc2626]'
                    : 'border-[var(--line)] focus:border-[var(--brand-blue)]'
                }`}
              />
              {errors.name && (
                <p
                  id="contact-name-error"
                  role="alert"
                  className="mt-1.5 text-xs text-[#dc2626]"
                >
                  {errors.name}
                </p>
              )}
            </div>

            <div className="flex flex-1 flex-col">
              <label
                htmlFor="contact-message"
                className="mb-2 block text-sm font-medium text-[var(--sea-ink)]"
              >
                Pesan
              </label>
              <textarea
                id="contact-message"
                name="message"
                required
                maxLength={2000}
                rows={4}
                placeholder="Ceritakan kebutuhan produk atau layanan Anda..."
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={
                  errors.message ? 'contact-message-error' : undefined
                }
                onChange={() =>
                  setErrors((current) =>
                    current.message
                      ? { ...current, message: undefined }
                      : current,
                  )
                }
                className={`min-h-[120px] w-full flex-1 resize-y border bg-[#f8fafc] px-4 py-3 text-[15px] leading-[1.7] text-[var(--sea-ink)] outline-none transition-colors placeholder:text-[#9aa1ab] focus:bg-white ${
                  errors.message
                    ? 'border-[#dc2626] focus:border-[#dc2626]'
                    : 'border-[var(--line)] focus:border-[var(--brand-blue)]'
                }`}
              />
              {errors.message && (
                <p
                  id="contact-message-error"
                  role="alert"
                  className="mt-1.5 text-xs text-[#dc2626]"
                >
                  {errors.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn-sweep mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 border-0 bg-[var(--brand-blue)] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--brand-blue)]"
            >
              <MessageCircle size={17} aria-hidden="true" />
              Kirim via WhatsApp
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}
