import Link from 'next/link'
import { roles } from '@/content/profile'
import { Icon } from '../icons'

export function Experience({ level = 3 }: { level?: 2 | 3 }) {
  const H = `h${level}` as const
  return (
    <div className="mt-12 border-b border-line">
      {roles.map((r, i) => (
        <details key={r.org} open={i === 0} className="fold group border-t border-line">
          <summary className="grid items-baseline gap-x-8 gap-y-1 py-7 pr-10 [&::marker]:hidden sm:grid-cols-[9rem_minmax(0,1fr)] relative">
            <span className="tabular-nums text-muted">{r.period}</span>
            <span>
              <H className="text-[clamp(1.45rem,1.2rem+0.9vw,2rem)] transition-colors group-hover:text-accent">{r.title}</H>
              <span className="mt-1 block text-muted">{r.org}, {r.place}</span>
            </span>
            <span className="plus absolute right-1 top-8"><Icon name="plus" /></span>
          </summary>
          <div className="grid gap-x-12 gap-y-8 pb-12 sm:pl-[11rem] lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div>
              <p className="text-lg">{r.summary}</p>
              <ul className="mt-4 grid gap-2 text-muted">{r.did.map((d) => <li key={d} className="flex gap-3"><span aria-hidden="true" className="mt-[0.8em] h-px w-4 shrink-0 bg-accent" />{d}</li>)}</ul>
              {r.href && <p className="mt-6"><Link href={r.href} className="link inline-flex items-center gap-2 py-1">Read the case study <Icon name="arrow" className="size-4" /></Link></p>}
            </div>
            <div>
              <dl className="grid gap-5">{r.results.map((x) => <div key={x.label}><dt className="text-muted">{x.label}</dt><dd className="figure text-2xl">{x.value}</dd></div>)}</dl>
              <p className="mt-6 border-t border-line pt-4 text-muted">{r.tools.join(', ')}</p>
            </div>
          </div>
        </details>
      ))}
    </div>
  )
}
