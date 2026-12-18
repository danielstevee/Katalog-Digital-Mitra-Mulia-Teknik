import { config } from 'dotenv'
import { sql } from 'drizzle-orm'

import { getDb } from './index.ts'
import { pin } from './schema.ts'
import { hashPin } from '../server/admin-auth.ts'

config({ path: ['.env.local', '.env'] })

const rawPin = process.argv[2]?.trim()
const label = process.argv[3]?.trim() || 'default'

if (!rawPin) {
  console.error('Penggunaan: pnpm db:set-pin <PIN> [label]')
  process.exit(1)
}

if (rawPin.length > 64) {
  console.error('PIN maksimal 64 karakter.')
  process.exit(1)
}

const db = getDb()

try {
  const hashed = hashPin(rawPin)
  await db
    .insert(pin)
    .values({
      label,
      pin: hashed,
    })
    .onConflictDoUpdate({
      target: pin.label,
      set: {
        pin: hashed,
        updatedAt: sql`now()`,
      },
    })

  console.log(
    `PIN admin untuk label "${label}" berhasil disimpan di tabel pin.`,
  )
} finally {
  await db.$client.end()
}
