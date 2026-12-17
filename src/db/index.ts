
import { drizzle } from 'drizzle-orm/node-postgres'

import * as schema from './schema.ts'

type Database = ReturnType<typeof drizzle>

let database: Database | undefined

export function getDb(): Database {
  if (database) return database

  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error(
      'DATABASE_URL belum dikonfigurasi pada environment server.',
    )
  }

  database = drizzle(connectionString, { schema })

  return database
}
