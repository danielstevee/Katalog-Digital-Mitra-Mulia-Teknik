
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as schema from './schema.ts'

type Database = ReturnType<typeof drizzle<typeof schema>>

let instance: Database | undefined

export function getDb(): Database {
  if (instance) return instance

  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error(
      'DATABASE_URL belum dikonfigurasi pada environment server.',
    )
  }

  // Supabase transaction-mode pooler does not support prepared statements.
  const client = postgres(connectionString, { prepare: false })
  instance = drizzle(client, { schema })

  return instance
}
