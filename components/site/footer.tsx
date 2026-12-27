import { SITE, type Site } from '@/content/site'
import { Logo } from '../logo'

export function Footer({ site }: { site: Site }) {
  return (
    <footer className="border-t border-line py-12">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
        <Logo className="h-auto w-[208px]" />
        <ul className="flex flex-wrap gap-x-7 gap-y-1 [&_a]:inline-block [&_a]:py-2">
          <li><a className="link link-quiet" href={site.linkedin} rel="me noopener">LinkedIn</a></li>
          {site.github && <li><a className="link link-quiet" href={site.github} rel="me noopener">GitHub</a></li>}
          <li><a className="link link-quiet" href={site.resume}>Résumé</a></li>
          <li><a className="link link-quiet" href={`mailto:${site.email}`}>Email</a></li>
        </ul>
        <p className="text-muted">{SITE.place}, {new Date().getFullYear()}</p>
      </div>
    </footer>
  )
}
