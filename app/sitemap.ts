import type { MetadataRoute } from 'next'
import { SITE } from '@/content/site'
import { cases } from '@/content/work'

export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/work/', ...cases.map((c) => `/work/${c.slug}/`), '/about/', '/contact/'].map((p) => ({ url: SITE.url + p }))
}
