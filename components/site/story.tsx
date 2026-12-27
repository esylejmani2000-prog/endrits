'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { chapters } from '@/content/story'
import { Engraving, type Pattern } from '../engraving'
import { Icon } from '../icons'
import { Picture } from '../picture'

const patterns: Pattern[] = [[6, 0.62, 3], [16, 0.58, 4], [7, 0.55, 5], [12, 0.6, 3], [9, 0.56, 4], [12, 0.52, 5], [20, 0.5, 6]]

/** The pattern stays in place and changes shape while the chapters scroll past it. */
export function Story() {
  const [active, setActive] = useState(0)
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i))
    }, { rootMargin: '-45% 0px -50%' })
    for (const li of list.current!.children) seen.observe(li)
    return () => seen.disconnect()
  }, [])

  const c = chapters[active]
  return (
    <section id="story" aria-labelledby="story-title" className="relative border-t border-line pt-24 lg:pt-32">
      <div className="wrap">
        <h2 id="story-title" className="h2 max-w-[18ch]">From a lab in Pristina to a school in Houston</h2>
        <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-x-20">
          <div className="hidden lg:block">
            <div className="sticky top-24 flex h-[calc(100svh-7rem)] flex-col items-center justify-center">
              <div className="relative grid aspect-square w-[min(100%,66svh)] place-items-center">
                <Engraving pattern={patterns[active]} alpha={0.6} live className="absolute inset-0 size-full" />
                <div className="relative grid size-[46%] place-items-center" aria-hidden="true">
                  {chapters.map((x, i) => (
                    <div key={x.id} className={`absolute inset-0 grid place-items-center transition-[opacity,scale] duration-1000 ease-calm ${i === active ? 'opacity-100' : 'scale-95 opacity-0'}`}>
                      {x.photo ? <span className="block size-full overflow-hidden rounded-full"><Picture id={x.photo} sizes="24rem" className={`size-full object-cover ${x.photo === 'medal' ? 'scale-[1.35] object-[36%_34%]' : 'object-[50%_18%]'}`} /></span>
                        : <span className="display text-[clamp(3rem,6vw,5.5rem)] leading-none">{x.years}</span>}
                    </div>
                  ))}
                </div>
              </div>
              <nav aria-label="Story chapters" className="mt-6">
                <ol className="flex">
                  {chapters.map((x, i) => (
                    <li key={x.id}>
                      <a href={`#${x.id}`} aria-current={i === active ? 'step' : undefined} aria-label={`${x.years}: ${x.title}`} className="group grid min-h-11 place-items-center px-3 text-[0.95rem] tabular-nums text-muted hover:text-ink aria-[current]:font-semibold aria-[current]:text-accent">
                        {x.years}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
              <p className="sr-only" aria-live="polite">{`${c.years}, ${c.place}`}</p>
            </div>
          </div>
          <ol ref={list} className="max-lg:mt-14">
            {chapters.map((x, i) => (
              <li key={x.id} id={x.id} data-i={i} className="flex flex-col justify-center max-lg:border-t max-lg:border-line max-lg:py-12 lg:min-h-[82svh] lg:first:min-h-[70svh]">
                <div className={`transition-opacity duration-700 ${i === active ? '' : 'lg:opacity-45'}`}>
                  {x.photo && <div className="mb-7 overflow-hidden rounded-xl lg:hidden"><Picture id={x.photo} sizes="92vw" className="aspect-[4/3] w-full object-cover object-[50%_22%]" /></div>}
                  <p className="text-muted"><span className="font-semibold text-accent">{x.years}</span>{' '}<span className="ml-2">{x.place}</span></p>
                  <h3 className="mt-3 text-[clamp(1.75rem,1.3rem+1.6vw,2.6rem)]">{x.title}</h3>
                  <div className="mt-5 grid max-w-[34rem] gap-4 text-lg text-muted">{x.text.map((t) => <p key={t}>{t}</p>)}</div>
                  {x.link && <p className="mt-6"><Link href={x.link.href} className="link inline-flex items-center gap-2 py-1">{x.link.label} <Icon name="arrow" className="size-4" /></Link></p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
