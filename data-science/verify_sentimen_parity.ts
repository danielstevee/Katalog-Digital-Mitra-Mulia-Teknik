// Sisi TypeScript dari uji kesetaraan sentimen.
// Dipanggil oleh verify_sentimen_parity.py:
//   node --import tsx data-science/verify_sentimen_parity.ts <ref.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'

import { predictSentiment } from '../src/server/sentiment/index.ts'

const [refPath, outPath] = process.argv.slice(2)
if (!refPath || !outPath) {
  console.error('Penggunaan: verify_sentimen_parity.ts <ref.json> <out.json>')
  process.exit(2)
}

const ref = JSON.parse(readFileSync(refPath, 'utf8')) as { texts: string[] }
const hasil = ref.texts.map((teks) => {
  const r = predictSentiment(teks)
  return { label: r.label, score: r.score }
})

writeFileSync(outPath, JSON.stringify(hasil))
console.log(`TypeScript selesai: ${hasil.length} teks diprediksi.`)
