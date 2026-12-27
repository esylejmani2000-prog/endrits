import 'server-only'
import { eq } from 'drizzle-orm'
import { DEFAULT_SETTINGS, type OsSettings } from '@/lib/os/types'
import type { Db } from './db'
import { settings } from './schema'

export async function readSettings(db: Db): Promise<OsSettings> {
  const [row] = await db.select().from(settings).where(eq(settings.key, 'os'))
  const v = (row?.value ?? {}) as Partial<OsSettings>
  return { ...DEFAULT_SETTINGS, ...v, gates: { ...DEFAULT_SETTINGS.gates, ...v.gates }, reminders: { ...DEFAULT_SETTINGS.reminders, ...v.reminders } }
}
export async function writeSettings(db: Db, patch: Partial<OsSettings>) {
  const value = { ...(await readSettings(db)), ...patch }
  await db.insert(settings).values({ key: 'os', value }).onConflictDoUpdate({ target: settings.key, set: { value } })
  return value
}
