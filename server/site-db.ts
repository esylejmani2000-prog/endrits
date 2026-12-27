import 'server-only'
import { eq } from 'drizzle-orm'
import { unstable_cache } from 'next/cache'
import { SITE_FIELDS, type Site } from '@/content/site'
import { rawDb } from './db'
import { settings } from './schema'

export const readSite = unstable_cache(
  async (): Promise<Partial<Site>> => {
    const [row] = await rawDb().select().from(settings).where(eq(settings.key, 'site'))
    const saved = (row?.value ?? {}) as Record<string, unknown>
    return Object.fromEntries(Object.keys(SITE_FIELDS).flatMap((k) => (typeof saved[k] === 'string' && saved[k] ? [[k, saved[k]]] : []))) as Partial<Site>
  },
  ['site'],
  { tags: ['site'], revalidate: 3600 },
)
