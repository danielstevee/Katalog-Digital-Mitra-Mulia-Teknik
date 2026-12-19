// Backfill label sentimen untuk feedback yang belum berlabel (sentiment_label IS NULL).
//
// Jalankan sekali setelah model sentimen terintegrasi:
//   pnpm db:backfill-sentiment
//
// Memakai model yang sama dengan jalur submit feedback (src/server/sentiment).
import { count, eq, isNull } from 'drizzle-orm'

import { getDb } from './index.ts'
import { feedback } from './schema.ts'
import { safePredictSentiment } from '../server/sentiment/index.ts'

async function backfill(): Promise<void> {
  const db = getDb()

  const rows = await db
    .select({ id: feedback.id, message: feedback.message })
    .from(feedback)
    .where(isNull(feedback.sentimentLabel))

  if (rows.length === 0) {
    console.log('Tidak ada feedback tanpa label sentimen.')
    process.exit(0)
  }

  console.log(`Memproses ${rows.length} feedback tanpa label...`)

  let berhasil = 0
  let gagal = 0

  for (const row of rows) {
    const hasil = safePredictSentiment(row.message)
    if (!hasil) {
      gagal += 1
      console.warn(`  id=${row.id}: inferensi gagal, dibiarkan tanpa label.`)
      continue
    }

    await db
      .update(feedback)
      .set({ sentimentLabel: hasil.label, sentimentScore: hasil.score })
      .where(eq(feedback.id, row.id))
    berhasil += 1
    console.log(`  id=${row.id}: ${hasil.label} (${hasil.score.toFixed(4)})`)
  }

  const ringkasan = await db
    .select({ label: feedback.sentimentLabel, jumlah: count() })
    .from(feedback)
    .groupBy(feedback.sentimentLabel)
    .orderBy(feedback.sentimentLabel)

  console.log(`\nSelesai: ${berhasil} dilabeli, ${gagal} gagal.`)
  console.log('Distribusi sentimen seluruh feedback:')
  for (const baris of ringkasan) {
    console.log(`  ${baris.label ?? 'null (tanpa label)'}: ${baris.jumlah}`)
  }

  // Koneksi postgres menahan event loop; tutup paksa agar proses selesai.
  process.exit(0)
}

backfill().catch((error) => {
  console.error('[db:backfill-sentiment] gagal:', error)
  process.exit(1)
})
