import 'server-only'
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

export type Db = PostgresJsDatabase<typeof schema>

const store = globalThis as unknown as { __db?: Db }

export const hasDatabase = () => Boolean(process.env.DATABASE_URL)

/**
 * Unguarded connection. Only server/auth.ts (ownerDb), the contact form, the cron
 * job and the public content reader may import this; tests/guard.test.ts enforces it.
 */
export function rawDb(): Db {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
  store.__db ??= drizzle(postgres(process.env.DATABASE_URL, { max: 5, prepare: false, idle_timeout: 20 }), { schema })
  return store.__db
}
