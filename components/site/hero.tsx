import type { Site } from '@/content/site'
import { Engraving } from '../engraving'
import { Icon } from '../icons'
import { Picture } from '../picture'

const MICRO = 'Building products · Solving problems · Creating meaningful impact · '

export function Hero({ site }: { site: Site }) {
  const lines = site.headline.split(/(?<=\.)\s+/)
  return (
    <section className="relative overflow-hidden pb-16 pt-28 lg:min-h-svh lg:pb-10 lg:pt-32" aria-labelledby="headline">
      <div className="wrap grid items-center gap-y-10 lg:min-h-[calc(100svh-10.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-x-10">
        <div className="relative z-10 max-lg:order-2">
          <p className="rise text-xl">Endrit Sylejmani</p>
          <h1 id="headline" className="mt-4 text-[clamp(2.45rem,1.2rem+4.6vw,4.9rem)] leading-[1.06] tracking-[-0.015em]">
            {lines.map((l, i) => <span key={l} className="rise block" style={{ animationDelay: `${0.12 + i * 0.16}s` }}>{l}{' '}</span>)}
          </h1>
          <p className="rise mt-7 max-w-[34rem] text-lg text-muted lg:text-xl lg:leading-relaxed" style={{ animationDelay: '0.65s' }}>{site.intro}</p>
          <div className="rise mt-9 flex flex-wrap items-center gap-3" style={{ animationDelay: '0.8s' }}>
            <a href="#work" className="btn btn-primary">Explore my work <Icon name="down" /></a>
            <a href={site.resume} className="btn btn-line">View my résumé</a>
            <a href="#contact" className="link ml-2 py-2">Get in touch</a>
          </div>
        </div>
        <div className="relative mx-auto w-[min(62vw,17rem)] max-lg:order-1 max-lg:my-8 lg:w-[22rem]">
          <Engraving pattern={[12, 0.45, 5]} aspect={0.86} alpha={0.55} live draw className="pointer-events-none absolute left-1/2 top-1/2 h-[215%] w-[245%] -translate-x-1/2 -translate-y-1/2" />
          <div className="relative overflow-hidden rounded-[50%] bg-surface">
            <Picture id="portrait" sizes="(min-width: 64rem) 22rem, 62vw" priority className="aspect-[61/78] w-full object-cover" />
          </div>
          <svg viewBox="0 0 610 780" aria-hidden="true" className="absolute -inset-[4.5%] h-[109%] w-[109%] overflow-visible fill-muted font-sans">
            <path id="micro" d="M305 6a299 384 0 1 1-.1 0" fill="none" />
            <text fontSize="13" letterSpacing="1.2"><textPath href="#micro" textLength="2140">{MICRO.repeat(4)}</textPath></text>
          </svg>
        </div>
      </div>
    </section>
  )
}
