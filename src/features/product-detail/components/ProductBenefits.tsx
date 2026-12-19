
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

const FEATURED_FAQ = {
  question:
    'Bagaimana cara mengetahui produk yang sesuai dengan kebutuhan saya?',
  answer:
    'Setiap produk memiliki fungsi dan spesifikasi yang berbeda. Anda dapat menyampaikan kebutuhan serta informasi peralatan yang digunakan kepada tim kami untuk mendapatkan informasi dan rekomendasi produk yang sesuai dengan kebutuhan operasional Anda.',
}

const FAQ_ITEMS = [
  {
    question: 'Apakah setiap produk memiliki spesifikasi dan informasi teknis?',
    answer:
      'Informasi yang tersedia pada katalog dapat berbeda untuk setiap produk. Untuk spesifikasi teknis, kode komponen, atau dokumen pendukung yang belum tercantum, silakan minta konfirmasi kepada tim kami sebelum melakukan pembelian.',
  },
  {
    question:
      'Bagaimana memastikan kompatibilitas produk dengan peralatan yang digunakan?',
    answer:
      'Periksa merek dan tipe kompresor atau peralatan yang digunakan, lalu cocokkan dengan kode komponen. Anda juga dapat menyampaikan informasi tersebut kepada tim kami untuk membantu memeriksa kesesuaian produk.',
  },
  {
    question:
      'Apakah tersedia bantuan untuk konsultasi sebelum pembelian produk?',
    answer:
      'Anda dapat menghubungi tim Mitra Mulia Teknik untuk mendiskusikan kebutuhan produk, informasi teknis, serta opsi pembelian atau penyewaan sebelum menentukan pilihan.',
  },
  {
    question:
      'Bagaimana cara mendapatkan informasi harga dan ketersediaan produk?',
    answer:
      'Harga yang ditampilkan pada halaman ini merupakan estimasi dari data katalog. Hubungi tim kami untuk mendapatkan konfirmasi harga penawaran, stok, dan ketersediaan produk terbaru.',
  },
]

export default function ProductBenefits() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <section
      aria-labelledby="product-benefits-title"
      className="py-12 sm:py-16"
    >
      {/* FEATURED FAQ */}
      <div className="bg-[#0142BC] px-6 py-8 text-white sm:px-10 sm:py-10">
        <h2
          id="product-benefits-title"
          className="max-w-2xl text-2xl leading-tight font-semibold text-white sm:text-3xl"
        >
          Mengapa Memilih Produk Mitra Mulia Teknik?
        </h2>

        <div className="mt-5 max-w-4xl">
          <h3 className="text-base leading-7 font-semibold text-white sm:text-lg">
            {FEATURED_FAQ.question}
          </h3>

          <p className="mt-3 text-sm leading-6 text-white/90 sm:text-[15px]">
            {FEATURED_FAQ.answer}
          </p>
        </div>
      </div>

      {/* FAQ ACCORDION */}
      <div className="divide-y divide-[#E7E7E7] border-b border-[#E7E7E7]">
        {FAQ_ITEMS.map((item, index) => {
          const isOpen = openIndex === index
          const panelId = `product-faq-panel-${index}`

          return (
            <article key={item.question} className="bg-white">
              <h3 className="m-0">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className={`group flex w-full items-center justify-between gap-5 px-5 py-4 text-left text-sm font-medium text-[#24272B] transition-colors duration-200 hover:bg-[#D9D9D9] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0142BC] sm:px-7 ${
                    isOpen ? 'bg-[#D9D9D9]' : 'bg-white'
                  }`}
                >
                  <span className="transition-colors duration-200 ">
                    {item.question}
                  </span>

                  <ChevronDown
                    aria-hidden="true"
                    size={18}
                    className={`shrink-0 text-[#555B63] transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
                      isOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </button>
              </h3>

              {/* ANIMATED ANSWER PANEL */}
              <div
                id={panelId}
                aria-hidden={!isOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${
                  isOpen
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div
                    className={`bg-[#D9D9D9] px-5 pt-0 pb-5 text-sm leading-6 text-[#45494F] transition-transform duration-300 ease-in-out motion-reduce:transition-none sm:px-7 ${
                      isOpen
                        ? 'translate-y-0'
                        : '-translate-y-2'
                    }`}
                  >
                    {item.answer}
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
