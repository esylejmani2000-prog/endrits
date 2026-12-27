import Link from 'next/link'
import { cases, type Case } from '@/content/work'
import { Engraving } from '../engraving'
import { Icon } from '../icons'
import { Picture } from '../picture'

function Row({ c, level }: { c: Case; level: 2 | 3 }) {
  const H = `h${level}` as const
  return (
    <li className="group relative grid items-center gap-6 border-t border-line py-10 sm:grid-cols-[11rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_auto] lg:gap-12">
      <Engraving pattern={c.pattern} alpha={0.8} className="aspect-square w-32 transition-[rotate,scale] duration-[1.6s] ease-calm group-hover:rotate-[24deg] group-hover:scale-105 sm:w-full" />
      <div>
        <H className="text-[clamp(1.7rem,1.3rem+1.5vw,2.5rem)]"><Link href={`/work/${c.slug}/`} className="after:absolute after:inset-0">{c.name}</Link></H>
        <p className="mt-3 max-w-[36rem] text-lg text-muted">{c.summary}</p>
        <p className="mt-3">{c.status}</p>
      </div>
      <span className="hidden size-14 place-items-center rounded-full border border-strong transition-colors duration-500 group-hover:border-accent group-hover:bg-accent group-hover:text-on-accent lg:grid"><Icon name="arrow" /></span>
    </li>
  )
}

export function WorkList({ level = 3 }: { level?: 2 | 3 }) {
  const [first, ...rest] = cases
  const H = `h${level}` as const
  return (
    <>
      <article className="group relative mt-12 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
          <div className="flex flex-col p-7 sm:p-10 lg:p-12">
            <H className="text-[clamp(2.2rem,1.6rem+2vw,3.4rem)]"><Link href={`/work/${first.slug}/`} className="after:absolute after:inset-0">{first.name}</Link></H>
            <p className="mt-4 text-lg text-muted">{first.summary}</p>
            <p className="mt-4">{first.status}</p>
            <p className="mt-8 flex items-center gap-2 font-semibold text-accent lg:mt-auto lg:pt-10">Try the balance calculator <Icon name="arrow" className="size-4 transition-transform duration-500 group-hover:translate-x-1" /></p>
          </div>
          <div className="relative min-h-64 overflow-hidden bg-raised max-lg:order-first lg:min-h-[30rem]">
            <Engraving pattern={first.pattern} alpha={0.55} className="absolute -right-1/4 -top-1/3 aspect-square w-[95%]" />
            <div className="absolute left-[9%] top-[16%] w-[112%] overflow-hidden rounded-xl shadow-2xl transition-transform duration-[1.2s] ease-calm group-hover:-translate-y-2">
              <Picture id="seedpay-homepage" sizes="(min-width: 64rem) 52rem, 110vw" className="w-full" />
            </div>
          </div>
        </div>
      </article>
      <ul className="mt-10 border-b border-line">{rest.map((c) => <Row key={c.slug} c={c} level={level} />)}</ul>
    </>
  )
}
