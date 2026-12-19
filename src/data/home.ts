import {
  SERVICE_MAINTENANCE_MESSAGE,
  SERVICE_PRE_ORDER_MESSAGE,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '@/lib/whatsapp'

export type HomeSlide = {
  image: string
  title: string
  description: string
}

export type WhyUsItem = {
  number: string
  title: string
  description: string
  image: string
}

export type SearchKeyword = {
  label: string
  size: 'lg' | 'sm'
}

export type ServiceItem = {
  title: string
  description: string
  image: string
  reverse: boolean
  waMessage: string
}

export type ContactInfo = {
  company: string
  address: string
  phoneDisplay: string
  phoneHref: string
  whatsappUrl: string
  mapsUrl: string
  mapsEmbedUrl: string
}

export const contactInfo: ContactInfo = {
  company: 'CV. Mitra Mulia Teknik',
  address:
    'Pd. Benowo Indah Blok WW No.11, Babat Jerawat, Kec. Pakal, Surabaya, Jawa Timur 60197',
  phoneDisplay: WHATSAPP_DISPLAY,
  phoneHref: `tel:+${WHATSAPP_NUMBER}`,
  whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}`,
  mapsUrl:
    'https://www.google.com/maps/place/CV.+Mitra+Mulia+Teknik,+Pd.+Benowo+Indah+Blok+WW+No.11,+Babat+Jerawat,+Kec.+Pakal,+Surabaya,+Jawa+Timur+60197/data=!4m2!3m1!1s0x2dd7ffe4be7d6133:0x528754d8b3efcafb!18m1!1e1?utm_source=mstt_1&entry=gps&coh=192189&g_ep=CAESBzI2LjQ5LjEYACDXggMqWSw5NDIwNzM5NCwxMDA4NDgxMDIsMTAwODM4NTU0LDEwMDgyNTAyNSwxMDA4Mjc5NzUsMTAwODM4MzU5LDEyMTgxNjQ2MSwxMDA4NDU5MzgsMTAwODQ3NDQ1QgJJRA%3D%3D&skid=e31a73fb-f40b-474c-a79d-19c1d1c875a6',
  mapsEmbedUrl:
    'https://www.google.com/maps?q=CV.%20Mitra%20Mulia%20Teknik%2C%20Pd.%20Benowo%20Indah%20Blok%20WW%20No.11%2C%20Babat%20Jerawat%2C%20Kec.%20Pakal%2C%20Surabaya%2C%20Jawa%20Timur%2060197&output=embed',
}

export const homeSlides: HomeSlide[] = [
  {
    image: '/slide1.png',
    title: 'Solusi Kebutuhan Industri',
    description:
      'Mitra Mulia Teknik hadir untuk menyediakan berbagai kebutuhan komponen dan perlengkapan industri. Kami berkomitmen membantu pelanggan menemukan produk yang sesuai untuk mendukung kebutuhan dan operasional peralatan industri.',
  },
  {
    image: '/slide2.png',
    title: 'Solusi Sistem Kompresor Udara',
    description:
      'Mitra Mulia Teknik menyediakan sistem kompresor udara untuk berbagai kebutuhan produksi industri. Kami membantu memilih unit yang sesuai dengan kapasitas dan kondisi operasional Anda. Kami siap mendampingi penggunanya.',
  },
  {
    image: '/slide3.png',
    title: 'Produk Filtrasi Udara Industri',
    description:
      'Kami menawarkan produk filtrasi udara industri untuk menjaga kualitas udara dan melindungi peralatan. Berbagai pilihan filter tersedia sesuai dengan kebutuhan proses produksi Anda. Tim kami siap membantu Anda.',
  },
  {
    image: '/slide4.png',
    title: 'Layanan Servis dan Pemeliharaan',
    description:
      'Mitra Mulia Teknik melayani servis dan pemeliharaan mesin industri secara berkala dan terencana. Kami membantu menjaga peralatan tetap beroperasi dengan baik serta meminimalkan gangguan. Teknisi kami berpengalaman di lapangan.',
  },
  {
    image: '/slide5.png',
    title: 'Dukungan Spare Part Industri',
    description:
      'Kami menyediakan dukungan spare part industri untuk kebutuhan penggantian dan perawatan rutin. Komponen yang kami tawarkan dipilih agar sesuai dengan peralatan yang Anda gunakan. Kami menjaga kelancaran operasional Anda.',
  },
]

export const whyUsItems: WhyUsItem[] = [
  {
    number: '01',
    title: 'Pengalaman Lebih dari 20 Tahun',
    description:
      'Dengan pengalaman lebih dari 20 tahun, Mitra Mulia Teknik telah hadir untuk memenuhi berbagai kebutuhan komponen dan peralatan industri. Kami terus berupaya memberikan solusi yang sesuai dengan kebutuhan pelanggan.',
    image: '/slide1.png',
  },
  {
    number: '02',
    title: 'Penjualan Produk Industri',
    description:
      'Kami menyediakan berbagai pilihan komponen dan perlengkapan industri, khususnya untuk kebutuhan kompresor. Pelanggan dapat menemukan beragam produk sesuai kebutuhan peralatan dan operasional mereka.',
    image: '/slide2.png',
  },
  {
    number: '03',
    title: 'Penyewaan Peralatan',
    description:
      'Selain penjualan, kami juga menyediakan layanan penyewaan peralatan industri sebagai alternatif bagi pelanggan yang membutuhkan peralatan untuk jangka waktu tertentu.',
    image: '/slide3.png',
  },
  {
    number: '04',
    title: 'Pemeliharaan dan Perbaikan',
    description:
      'Kami menyediakan layanan pemeliharaan dan perbaikan untuk menjaga kondisi peralatan tetap optimal. Dengan penanganan yang tepat, kami membantu mendukung kinerja mesin dan kelancaran operasional pelanggan.',
    image: '/slide4.png',
  },
]

export const searchKeywordRows: SearchKeyword[][] = [
  [
    { label: 'Auto Drain', size: 'lg' },
    { label: 'Thermostat', size: 'sm' },
    { label: 'Prefilter', size: 'lg' },
    { label: 'Oli Kompresor', size: 'sm' },
    { label: 'Mechanical Seal', size: 'lg' },
    { label: 'Pressure Sensor', size: 'sm' },
  ],
  [
    { label: 'Controller', size: 'sm' },
    { label: 'Pressure Switch', size: 'lg' },
    { label: 'Sparepart Kompresor', size: 'sm' },
    { label: 'Komponen Industri', size: 'lg' },
  ],
]

export const serviceItems: ServiceItem[] = [
  {
    title: 'Pre-Order',
    description:
      'Kami menyediakan layanan pemesanan awal (pre-order) bagi pelanggan yang membutuhkan unit peralatan industri dengan spesifikasi khusus (custom). Layanan ini memungkinkan Anda menyesuaikan kapasitas dan fitur mesin agar tepat guna sesuai kebutuhan operasional proyek atau perusahaan.',
    image: '/pre-order.png',
    reverse: false,
    waMessage: SERVICE_PRE_ORDER_MESSAGE,
  },
  {
    title: 'Pemeliharaan dan Perbaikan',
    description:
      'Kami menyediakan layanan pemeliharaan dan perbaikan peralatan industri untuk membantu menjaga kondisi serta mendukung kinerja mesin. Dengan perawatan yang tepat, peralatan dapat terus menunjang kebutuhan operasional pelanggan.',
    image: '/jasa.png',
    reverse: true,
    waMessage: SERVICE_MAINTENANCE_MESSAGE,
  },
]

