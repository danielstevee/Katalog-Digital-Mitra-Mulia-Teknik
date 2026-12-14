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
