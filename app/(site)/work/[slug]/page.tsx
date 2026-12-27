import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Balance } from '@/components/cases/balance'
import { Payroll } from '@/components/cases/payroll'
import { approval, interviews, Stepper } from '@/components/cases/stepper'
import { Engraving } from '@/components/engraving'
import { Icon } from '@/components/icons'
import { Picture } from '@/components/picture'
import { media, type MediaId } from '@/content/media'
import { caseBySlug, cases } from '@/content/work'

export const dynamicParams = false
export const generateStaticParams = () => cases.map((c) => ({ slug: c.slug }))
type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = caseBySlug((await params).slug)
  return c ? { title: c.name, description: `${c.summary} ${c.status}`, alternates: { canonical: `/work/${c.slug}/` } } : {}
}

export default async function CasePage({ params }: Props) {
  const c = caseBySlug((await params).slug)
  if (!c) notFound()
  const next = cases[(cases.indexOf(c) + 1) % cases.length]
  const body = 'grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]'
  return (
    <article>
      <header className="relative overflow-hidden pb-16 pt-32 lg:pb-24 lg:pt-44">
        <Engraving pattern={c.pattern} alpha={0.5} live draw className="pointer-events-none absolute -right-[18rem] -top-[8rem] aspect-square w-[58rem] max-lg:-right-[24rem] max-lg:opacity-60" />
        <div className="wrap relative">
          <Link href="/work/" className="link link-quiet inline-flex items-center gap-2 py-2"><Icon name="left" className="size-4" /> All projects</Link>
          <p className="mt-8 text-xl">{c.name}</p>
          <h1 className="mt-3 max-w-[16ch] text-[clamp(2.5rem,1.6rem+4vw,5rem)] leading-[1.06]">{c.title}</h1>
          <p className="mt-6 max-w-[36rem] text-lg text-muted lg:text-xl">{c.summary}</p>
          <dl className="mt-12 grid gap-x-10 gap-y-5 border-t border-line pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {[['Status', c.status], ['My role', c.role], ['When', c.period], ['Tools', c.tools.join(', ')]].map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="mt-1">{v}</dd></div>)}
          </dl>
        </div>
      </header>

      <section className={`wrap border-t border-line py-16 lg:py-24 ${body}`}><h2 className="h2">The problem</h2><div className="grid max-w-[42rem] gap-5 text-lg lg:text-xl lg:leading-relaxed">{c.problem.map((p) => <p key={p}>{p}</p>)}</div></section>

      <section className="border-y border-line bg-[color-mix(in_oklab,var(--surface)_45%,var(--bg))] py-16 lg:py-24"><div className="wrap">
        <h2 className="h2">{c.interactive === 'balance' ? 'Try the rule' : 'How it works'}</h2>
        <p className="mb-10 mt-5 max-w-[42rem] text-lg text-muted">{c.interactiveIntro}</p>
        {c.interactive === 'balance' && <Balance />}
        {c.interactive === 'approval' && <Stepper steps={approval} pattern={c.pattern} />}
        {c.interactive === 'interviews' && <Stepper steps={interviews} pattern={c.pattern} loop />}
        {c.interactive === 'payroll' && <Payroll />}
      </div></section>

      <section className={`wrap py-16 lg:py-24 ${body}`}><h2 className="h2">The solution</h2><dl className="max-w-[42rem]">{c.solution.map((s) => <div key={s.title} className="border-t border-line py-6 first:border-0 first:pt-0"><dt className="display text-2xl">{s.title}</dt><dd className="mt-2 text-lg text-muted">{s.text}</dd></div>)}</dl></section>

      {c.shots && (
        <section className="wrap pb-16 lg:pb-24" aria-labelledby="shots">
          <h2 id="shots" className="text-3xl">Screens from the prototype</h2><p className="mt-2 text-muted">Every school, family and amount shown is fictional.</p>
          <div className="mt-8 columns-1 gap-8 sm:columns-2">{c.shots.map((id) => <figure key={id} className="mb-8 break-inside-avoid rounded-2xl border border-line bg-raised p-5 sm:p-8"><Picture id={id as MediaId} sizes="(min-width: 64rem) 34rem, 88vw" className="mx-auto h-auto max-h-[34rem] w-auto rounded-lg" /><figcaption className="mt-5 text-muted">{(media[id as MediaId] as { caption?: string }).caption}</figcaption></figure>)}</div>
        </section>
      )}

      <section className={`wrap border-t border-line py-16 lg:py-24 ${body}`}><h2 className="h2">How I worked</h2><ol className="max-w-[42rem]">{c.process.map((s, i) => <li key={s.title} className="grid grid-cols-[3rem_minmax(0,1fr)] border-t border-line py-6 first:border-0 first:pt-0"><span aria-hidden="true" className="display text-2xl text-accent">{i + 1}</span><div><h3 className="text-2xl">{s.title}</h3><p className="mt-2 text-lg text-muted">{s.text}</p></div></li>)}</ol></section>

      <section className={`wrap border-t border-line py-16 lg:py-24 ${body}`}><h2 className="h2">Where it stands</h2><div className="grid max-w-[42rem] gap-4 text-lg lg:text-xl">{c.outcome.map((o) => <p key={o}>{o}</p>)}</div></section>
      {c.lessons.length > 0 && <section className={`wrap border-t border-line py-16 lg:py-24 ${body}`}><h2 className="h2">What I learned</h2><ul className="grid max-w-[42rem] gap-6">{c.lessons.map((l) => <li key={l} className="display text-2xl leading-snug sm:text-3xl">{l}</li>)}</ul></section>}

      <Link href={`/work/${next.slug}/`} className="group relative block overflow-hidden border-t border-line py-16 transition-colors duration-700 hover:bg-surface lg:py-24">
        <Engraving pattern={next.pattern} alpha={0.55} className="absolute -bottom-1/2 right-[4%] aspect-square h-[200%] transition-[rotate] duration-[1.6s] ease-calm group-hover:rotate-12 max-sm:opacity-40" />
        <span className="wrap relative block"><span className="text-muted">Next project</span><span className="display mt-2 flex items-center gap-4 text-[clamp(2rem,1.4rem+2.6vw,3.6rem)] leading-tight">{next.name} <Icon name="arrow" className="size-8" /></span></span>
      </Link>
    </article>
  )
}
