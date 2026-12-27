import type { Metadata } from 'next'
import { Awards } from '@/components/site/awards'
import { Experience } from '@/components/site/experience'
import { earlier, education, languages } from '@/content/profile'
import { getSite } from '@/server/site'

export const metadata: Metadata = { title: 'Experience', description: 'Roles, education, languages and awards of Endrit Sylejmani, who works across product, school finance and operations in Houston, Texas.', alternates: { canonical: '/about/' } }

export default async function About() {
  const site = await getSite()
  return (
    <div className="pb-28 pt-36 lg:pt-44">
      <section className="wrap" aria-labelledby="t">
        <h1 id="t" className="max-w-[17ch] text-[clamp(2.5rem,1.7rem+3.6vw,4.6rem)]">I’ve spent most of my career inside the work software is meant to help</h1>
        <p className="mt-7 max-w-[38rem] text-lg text-muted lg:text-xl">{site.now}</p>
        <p className="mt-8"><a href={site.resume} className="btn btn-line">Download résumé (PDF)</a></p>
        <Experience level={2} />
      </section>
      <section className="wrap mt-24 grid gap-x-20 gap-y-16 lg:grid-cols-2">
        <div>
          <h2 className="h2">Education</h2>
          <ul className="mt-8">{education.map((e) => <li key={e.school} className="border-t border-line py-6"><p className="text-muted">{e.when}</p><h3 className="mt-1 text-2xl">{e.school}</h3><p className="mt-2">{e.degree}</p><p className="mt-1 text-muted">{e.detail}</p></li>)}</ul>
        </div>
        <div>
          <h2 className="h2">Earlier roles</h2>
          <ul className="mt-8">{earlier.map((e) => <li key={e.where} className="border-t border-line py-4"><p className="font-semibold">{e.what}</p><p className="text-muted">{e.where}, {e.when}</p></li>)}</ul>
          <h2 className="mt-14 text-3xl">Languages</h2><p className="mt-3 text-muted">{languages}</p>
        </div>
      </section>
      <section className="wrap mt-24" aria-labelledby="a"><h2 id="a" className="h2">Achievements</h2><Awards /></section>
    </div>
  )
}
