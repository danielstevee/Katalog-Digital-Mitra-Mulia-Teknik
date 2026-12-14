import { db } from './index.ts'
import { products } from './schema.ts'

const dummyProducts: (typeof products.$inferInsert)[] = [
  {
    name: 'Kompresor Angin Industri 5 HP',
    description:
      'Kompresor angin industri dengan kapasitas menengah untuk mendukung proses produksi dan perawatan peralatan pabrik.',
    price: 18500000,
    category: 'Kompresor',
    specifications: { daya: '5 HP', kapasitas: '500 L/menit' },
    compatibility: ['Filter Udara', 'Oil Separator'],
    imageUrl: '/slide2.png',
    status: 'published',
  },
  {
    name: 'Kompresor Angin Portable 3 HP',
    description:
      'Kompresor portabel yang mudah dipindahkan untuk kebutuhan perawatan di lapangan dan pekerjaan skala kecil.',
    price: 9250000,
    category: 'Kompresor',
    specifications: { daya: '3 HP', kapasitas: '280 L/menit' },
    compatibility: ['Filter Udara', 'Selang Angin'],
    imageUrl: '/slide2.png',
    status: 'published',
  },
  {
    name: 'Prefilter Udara Industri',
    description:
      'Prefilter untuk menyaring debu dan partikel kasar sebelum udara masuk ke sistem kompresor.',
    price: 1250000,
    category: 'Filtrasi',
    specifications: { ukuran: '20 inci', material: 'Aluminium' },
    compatibility: ['Kompresor 5 HP', 'Kompresor 10 HP'],
    imageUrl: '/slide3.png',
    status: 'published',
  },
  {
    name: 'Afterfilter Udara Industri',
    description:
      'Afterfilter untuk menghilangkan sisa minyak dan partikel halus agar udara tetap bersih saat digunakan.',
    price: 1575000,
    category: 'Filtrasi',
    specifications: { ukuran: '20 inci', efisiensi: '99,9%' },
    compatibility: ['Kompresor 5 HP', 'Kompresor 10 HP'],
    imageUrl: '/slide3.png',
    status: 'published',
  },
  {
    name: 'Paket Filtrasi Kompresor',
    description:
      'Paket lengkap prefilter dan afterfilter untuk menjaga kualitas udara pada sistem kompresor industri.',
    price: 2600000,
    category: 'Filtrasi',
    specifications: { isi: 'Prefilter + Afterfilter', ukuran: '20 inci' },
    compatibility: ['Kompresor 5 HP', 'Kompresor 10 HP'],
    imageUrl: '/slide3.png',
    status: 'published',
  },
  {
    name: 'Oil Separator Kompresor',
    description:
      'Sparepart pemisah minyak untuk menjaga kinerja kompresor dan mengurangi konsumsi pelumas.',
    price: 890000,
    category: 'Sparepart',
    specifications: { tipe: 'Cartridge', umur: '2000 jam' },
    compatibility: ['Kompresor 5 HP', 'Kompresor 10 HP'],
    imageUrl: '/slide5.png',
    status: 'published',
  },
  {
    name: 'Kit Perawatan Mesin Industri',
    description:
      'Kumpulan sparepart rutin untuk perawatan berkala mesin dan peralatan produksi industri.',
    price: 3400000,
    category: 'Sparepart',
    specifications: { isi: 'Filter + Seal + O-ring', periode: '3 bulan' },
    compatibility: ['Mesin Produksi', 'Panel Kontrol'],
    imageUrl: '/slide5.png',
    status: 'published',
  },
  {
    name: 'Kompresor Angin Industri 10 HP',
    description:
      'Kompresor berkapasitas besar untuk kebutuhan produksi dengan beban kerja tinggi.',
    price: 32500000,
    category: 'Kompresor',
    specifications: { daya: '10 HP', kapasitas: '1100 L/menit' },
    compatibility: ['Filter Udara', 'Oil Separator'],
    imageUrl: '/slide2.png',
    status: 'draft',
  },
]

async function seed() {
  const existing = await db.select({ id: products.id }).from(products).limit(1)

  if (existing.length > 0) {
    console.log('Seed dilewati: tabel products sudah berisi data.')
    return
  }

  await db.insert(products).values(dummyProducts)
  console.log(`Seed selesai: ${dummyProducts.length} produk dimasukkan.`)
}

await seed()
await db.$client.end()
