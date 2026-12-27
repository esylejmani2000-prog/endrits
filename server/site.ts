import 'server-only'
import { SITE_FIELDS, type Site } from '@/content/site'

/** Public text. Only the `site` row is read; if the database is missing or down, the defaults are used. */
export async function getSite(): Promise<Site> {
  if (process.env.NEXT_PUBLIC_STATIC || !process.env.DATABASE_URL) return SITE_FIELDS
  try {
    const { readSite } = await import('./site-db')
    return { ...SITE_FIELDS, ...(await readSite()) }
  } catch {
    return SITE_FIELDS
  }
}
