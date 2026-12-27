// Applies the SQL files in drizzle/. Safe to run on every deploy.
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

if (!process.env.DATABASE_URL) {
  console.log('migrate: DATABASE_URL is not set, skipping. The public site works; /dashboard will show its setup page.')
} else {
  const sql = postgres(process.env.DATABASE_URL, { max: 1, onnotice: () => {} })
  await migrate(drizzle(sql), { migrationsFolder: 'drizzle' })
  await sql.end()
  console.log('migrate: database is up to date')
}
