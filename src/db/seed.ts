import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { inArray, sql } from 'drizzle-orm'

import { getDb } from './index.ts'
import { productRecommendations, products } from './schema.ts'

const db = getDb()

type ProductSeedRow = {
  id: number
  name: string
  category: string
  description: string
  price: number
}

type RecommendationSourceItem = {
  rank: number
  item_type: 'product' | 'service'
  id: number
  score: number
  reason: string
}

type RecommendationSource = {
  recommendations: Record<string, RecommendationSourceItem[]>
}

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const productSeedPath = resolve(projectRoot, 'data/seed/products.json')
const recommendationsPath = resolve(
  projectRoot,
  'public/data/ds/recommendations.json',
)

// The previous repository seed inserted these demo rows with fake prices and
// placeholder local images. Clear only those recognizable legacy rows once.
const legacyDummyNames = [
  'Kompresor Angin Industri 5 HP',
  'Kompresor Angin Portable 3 HP',
  'Prefilter Udara Industri',
  'Afterfilter Udara Industri',
  'Paket Filtrasi Kompresor',
  'Oil Separator Kompresor',
  'Kit Perawatan Mesin Industri',
  'Kompresor Angin Industri 10 HP',
]

async function readJson<T>(path: string): Promise<T> {
  const content = await readFile(path, 'utf8')
  return JSON.parse(content) as T
}

function validateProducts(rows: ProductSeedRow[]): void {
  const ids = new Set<number>()

  for (const product of rows) {
    if (!Number.isInteger(product.id) || product.id < 1 || product.id > 80) {
      throw new Error(`ID produk tidak valid: ${product.id}`)
    }
    if (ids.has(product.id)) {
      throw new Error(`ID produk duplikat: ${product.id}`)
    }
    if (
      !product.name.trim() ||
      !product.category.trim() ||
      !product.description.trim()
    ) {
      throw new Error(`Data produk wajib belum lengkap pada ID ${product.id}`)
    }
    if (!Number.isSafeInteger(product.price) || product.price < 0) {
      throw new Error(
        `Harga produk tidak valid pada ID ${product.id}: ${product.price}`,
      )
    }
    ids.add(product.id)
  }

  if (rows.length !== 79 || ids.has(77) || !ids.has(76) || !ids.has(78)) {
    throw new Error(
      'Dataset produk tidak sesuai kontrak: harus berisi 79 produk, ID 1–80 kecuali ID 77.',
    )
  }
}

async function seed() {
  const productRows = await readJson<ProductSeedRow[]>(productSeedPath)
  const recommendationSource =
    await readJson<RecommendationSource>(recommendationsPath)

  validateProducts(productRows)
  const productIds = new Set(productRows.map((product) => product.id))

  const recommendationRows = Object.entries(
    recommendationSource.recommendations,
  ).flatMap(([sourceId, items]) => {
    const productId = Number(sourceId)
    if (!productIds.has(productId)) {
      throw new Error(
        `ID produk sumber rekomendasi tidak ditemukan: ${sourceId}`,
      )
    }

    return items
      .filter((item) => item.item_type === 'product')
      .map((item) => {
        if (!productIds.has(item.id)) {
          throw new Error(
            `ID produk rekomendasi tidak ditemukan: ${item.id} (produk sumber ${productId})`,
          )
        }
        if (item.id === productId) {
          throw new Error(
            `Produk ${productId} merekomendasikan dirinya sendiri.`,
          )
        }
        if (
          !Number.isInteger(item.rank) ||
          item.rank < 1 ||
          item.rank > 10 ||
          !Number.isFinite(item.score) ||
          item.score < 0 ||
          item.score > 1
        ) {
          throw new Error(
            `Ranking/skor rekomendasi tidak valid untuk produk ${productId}.`,
          )
        }

        return {
          productId,
          recommendedProductId: item.id,
          rank: item.rank,
          score: item.score,
          reason: item.reason,
        }
      })
  })

  await db.transaction(async (tx) => {
    // Remove old demo-only prices and placeholder images from the previous
    // hard-coded seed. Real admin-entered values are preserved on later runs.
    await tx
      .update(products)
      .set({ price: null, imageUrl: null })
      .where(inArray(products.name, legacyDummyNames))

    // Insert initial rows with original XLSX IDs and prices copied from
    // src/features/products/lib/seed-products.ts. On rerun, fill only NULL
    // prices and retain any non-NULL price edited by an admin.
    await tx
      .insert(products)
      .values(
        productRows.map((product) => ({
          id: product.id,
          name: product.name,
          category: product.category,
          description: product.description,
          price: product.price,
          imageUrl: null,
        })),
      )
      .onConflictDoUpdate({
        target: products.id,
        set: {
          name: sql`excluded.name`,
          category: sql`excluded.category`,
          description: sql`excluded.description`,
          // Populate prices from the existing frontend seed when the database
          // value is still NULL; keep any price already edited by an admin.
          price: sql`COALESCE(${products.price}, excluded.price)`,
          updatedAt: sql`now()`,
        },
      })

    // Recommendations are generated output, so replace this derived table
    // as a whole when reseeding from the current model export.
    await tx.delete(productRecommendations)
    if (recommendationRows.length > 0) {
      await tx.insert(productRecommendations).values(recommendationRows)
    }

    // Keep serial IDs for future admin-created products above the maximum ID.
    await tx.execute(sql`
      SELECT setval(
        pg_get_serial_sequence('public.products', 'id'),
        GREATEST(COALESCE((SELECT MAX(id) FROM public.products), 1), 1),
        true
      )
    `)
  })

  console.log(`Seed produk selesai: ${productRows.length} produk XLSX.`)
  console.log(
    `Seed rekomendasi selesai: ${recommendationRows.length} relasi produk dari model Data Science.`,
  )
}

try {
  await seed()
} finally {
  await db.$client.end()
}
