import type { Site } from '@/content/site'
import { Engraving } from '../engraving'
import { Icon } from '../icons'
import { ContactForm } from './contact-form'

export function Contact({ site, level = 2 }: { site: Site; level?: 1 | 2 }) {
  const H = `h${level}` as const
  return (
    <section id="contact" aria-labelledby="contact-title" className={`relative overflow-hidden ${level === 1 ? 'pb-28 pt-36 lg:pt-44' : 'border-t border-line py-28 lg:py-36'}`}>
      <Engraving pattern={[14, 0.2, 7]} alpha={0.38} live className="pointer-events-none absolute -right-[22rem] top-1/2 aspect-square w-[64rem] -translate-y-1/2 max-lg:-right-[30rem]" />
      <div className="wrap relative grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
        <div>
          <H id="contact-title" className="h2">Get in touch</H>
          <p className="mt-6 max-w-[28rem] text-lg text-muted">If you’re hiring, building something for schools, or have a process that still runs on email threads, write to me.</p>
          <ul className="mt-10 grid justify-items-start gap-2 text-lg [&_a]:py-1">
            <li className="max-w-full"><a href={`mailto:${site.email}`} className="link break-all">{site.email}</a></li>
            <li><a href={site.linkedin} rel="me noopener" className="link inline-flex items-center gap-1">LinkedIn <Icon name="out" className="size-4" /></a></li>
            <li><a href={site.resume} className="link">Résumé (PDF)</a></li>
          </ul>
        </div>
        <ContactForm email={site.email} />
      </div>
    </section>
  )
}
