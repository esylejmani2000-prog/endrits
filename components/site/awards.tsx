import { awards } from '@/content/profile'
import { Picture } from '../picture'

export function Awards() {
  return (
    <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
      <figure>
        <div className="overflow-hidden rounded-2xl"><Picture id="medal" sizes="(min-width: 64rem) 40rem, 92vw" className="w-full" /></div>
        <figcaption className="mt-3 text-muted">Receiving the Presidential Medal in Kosovo.</figcaption>
      </figure>
      <ul>
        {awards.map((a) => <li key={a.title} className="border-t border-line py-5 first:border-0 first:pt-0"><p className="display text-xl leading-snug sm:text-2xl">{a.title}</p><p className="mt-1 text-muted">{a.where}</p></li>)}
        <li className="border-t border-line py-5"><p className="display text-xl leading-snug sm:text-2xl">3.90 GPA, double major</p><p className="mt-1 text-muted">Minerva University, 2023</p></li>
      </ul>
    </div>
  )
}
