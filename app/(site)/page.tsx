import type { Metadata } from 'next'
import Link from 'next/link'
import { Awards } from '@/components/site/awards'
import { Contact } from '@/components/site/contact'
import { Experience } from '@/components/site/experience'
import { Hero } from '@/components/site/hero'
import { Skills } from '@/components/site/skills'
import { Story } from '@/components/site/story'
import { WorkList } from '@/components/site/work-list'
import { SITE } from '@/content/site'
import { getSite } from '@/server/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function Home() {
  const site = await getSite()
  const person = { '@context': 'https://schema.org', '@type': 'Person', name: SITE.name, url: SITE.url, address: { '@type': 'PostalAddress', addressLocality: 'Houston', addressRegion: 'TX', addressCountry: 'US' }, sameAs: [site.linkedin, site.github].filter(Boolean) }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }} />
      <Hero site={site} />
      <Story />
      <section id="work" aria-labelledby="work-title" className="border-t border-line py-24 lg:py-32"><div className="wrap">
        <h2 id="work-title" className="h2">Selected projects</h2>
        <p className="mt-5 max-w-[36rem] text-lg text-muted">Each one has something to try, and says plainly what is finished and what isn’t.</p>
        <WorkList />
      </div></section>
      <section id="experience" aria-labelledby="exp-title" className="border-t border-line py-24 lg:py-32"><div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 id="exp-title" className="h2">Experience</h2><Link href="/about/" className="link py-1">Education and earlier roles</Link></div>
        <Experience />
      </div></section>
      <section id="skills" aria-labelledby="skills-title" className="border-t border-line py-24 lg:py-32"><div className="wrap"><h2 id="skills-title" className="h2">What I bring</h2><Skills /></div></section>
      <section id="achievements" aria-labelledby="awards-title" className="border-t border-line py-24 lg:py-32"><div className="wrap"><h2 id="awards-title" className="h2">Achievements</h2><Awards /></div></section>
      <Contact site={site} />
    </>
  )
}
