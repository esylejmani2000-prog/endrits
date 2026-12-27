import type { Metadata } from 'next'
import { Footer } from '@/components/site/footer'
import { Header } from '@/components/site/header'
import { Motion } from '@/components/site/motion'
import { SITE } from '@/content/site'
import { getSite } from '@/server/site'

export const metadata: Metadata = {
  openGraph: { type: 'website', siteName: SITE.name, locale: 'en_US', url: '/', images: [{ url: '/social-share.png', width: 1200, height: 630, alt: 'Endrit Sylejmani logo' }] },
  twitter: { card: 'summary_large_image' },
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite()
  return (
    <>
      <a href="#main" className="btn btn-primary fixed left-3 top-3 z-[60] -translate-y-24 focus:translate-y-0">Skip to content</a>
      <Header resume={site.resume} />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer site={site} />
      <Motion />
    </>
  )
}
