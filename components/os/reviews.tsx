'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { addDays, formatDay, quarterOf } from '@/lib/os/dates'
import { saveReview } from '@/server/actions'
import type { Review } from '@/server/queries'
import { Icon } from '../icons'
import { Empty, Field, Head, Panel, Tabs, useAction } from './ui'

interface Facts { summary: string; habits: { name: string; met: number; reported: number }[]; ahead: string[]; behind: string[] }
interface Props { kind: 'week' | 'quarter'; end: string; from: string; reviews: Review[]; facts: Facts; metrics: string[] }
const FULL = { month: 'long', day: 'numeric', year: 'numeric' } as const
const name = (kind: string, end: string) => (kind === 'week' ? `Week of ${formatDay(addDays(end, -6))} to ${formatDay(end, { month: 'short', day: 'numeric', year: 'numeric' })}` : `Q${quarterOf(end).quarter} ${quarterOf(end).year}`)

export function Reviews({ kind, end, from, reviews, facts, metrics }: Props) {
  const router = useRouter()
  const saved = reviews.find((r) => r.periodEnd === end)
  return (
    <>
      <Head title="Reviews"><Tabs label="Review period" value={kind} items={[{ id: 'week', label: 'Weekly' }, { id: 'quarter', label: 'Quarterly' }]} onChange={(k) => router.push(`/dashboard/reviews/?kind=${k}`)} /></Head>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Guided key={end} kind={kind} end={end} saved={saved} metrics={metrics} />
        <Panel title="What was recorded">
          <p>{facts.summary}</p>
          <p className="mt-1 text-[0.95rem] text-muted">Since {formatDay(from, FULL)}.</p>
          {facts.habits.length > 0 && <ul className="mt-5">{facts.habits.map((h) => <li key={h.name} className="flex justify-between border-t border-line py-2"><span>{h.name}</span><span className="tabular-nums text-muted">{h.met} of {h.reported} met</span></li>)}</ul>}
          {([['Ahead of pace', facts.ahead], ['Behind pace', facts.behind]] as const).map(([t, l]) => l.length > 0 && <div key={t} className="mt-5"><h3 className="text-lg">{t}</h3><ul className="text-muted">{l.map((g) => <li key={g}>{g}</li>)}</ul></div>)}
        </Panel>
      </div>
      <Compare kind={kind} reviews={reviews} />
    </>
  )
}

function Guided({ kind, end, saved, metrics }: { kind: 'week' | 'quarter'; end: string; saved?: Review; metrics: string[] }) {
  const [step, setStep] = useState(0)
  const [f, setF] = useState({ accomplished: saved?.accomplished ?? '', heldBack: saved?.heldBack ?? '', aheadBehind: saved?.aheadBehind ?? '', change: saved?.change ?? '', priorities: [0, 1, 2].map((i) => saved?.priorities[i] ?? ''), metrics: saved?.metrics ?? {} })
  const { busy, run, error } = useAction()
  const next = kind === 'week' ? 'next week' : 'next quarter'
  type Key = 'accomplished' | 'heldBack' | 'aheadBehind' | 'priorities' | 'change' | 'metrics'
  const asks: { key: Key; q: string }[] = [
    { key: 'accomplished', q: 'What did I accomplish?' }, { key: 'heldBack', q: 'What held me back?' }, { key: 'aheadBehind', q: 'Which goals are ahead or behind?' },
    { key: 'priorities', q: `What are my three priorities for ${next}?` }, { key: 'change', q: 'What should I change?' }, ...(metrics.length ? [{ key: 'metrics' as const, q: 'This week’s counts' }] : []),
  ]
  const a = asks[step]
  const last = step === asks.length - 1
  return (
    <Panel>
      <p className="text-muted">{name(kind, end)}{saved && ', saved'}</p>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">{asks.map((x, i) => <span key={x.key} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? 'bg-accent' : 'bg-line'}`} />)}</div>
      <form className="mt-7" onSubmit={(e) => { e.preventDefault(); if (last) void run(() => saveReview({ kind, periodEnd: end, ...f })); else setStep(step + 1) }}>
        <h2 id="ask" className="text-[clamp(1.6rem,1.3rem+1.2vw,2.3rem)]">{a.q}</h2><p className="sr-only" aria-live="polite">Question {step + 1} of {asks.length}</p>
        <div className="mt-5 min-h-56">
          {a.key === 'priorities' ? <div className="grid gap-3">{f.priorities.map((v, i) => <input key={i} className="field" aria-label={`Priority ${i + 1}`} placeholder={`Priority ${i + 1}`} maxLength={300} value={v} onChange={(e) => setF({ ...f, priorities: f.priorities.map((x, j) => (j === i ? e.target.value : x)) })} />)}</div>
            : a.key === 'metrics' ? <div className="grid gap-4 sm:grid-cols-2">{metrics.map((m) => <Field key={m} label={m}>{(p) => <input {...p} className="field" value={f.metrics[m] ?? ''} onChange={(e) => { const t = e.target.value; setF({ ...f, metrics: { ...f.metrics, [m]: t === '' ? null : Number.isFinite(Number(t)) ? Number(t) : t } }) }} />}</Field>)}</div>
              : <textarea key={a.key} className="field min-h-48" aria-labelledby="ask" value={f[a.key]} onChange={(e) => setF({ ...f, [a.key]: e.target.value })} />}
        </div>
        {error && <p role="alert" className="mt-3 text-bad">{error}</p>}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button type="button" className="btn btn-line" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : last ? 'Save review' : <>Next <Icon name="arrow" className="size-4" /></>}</button>
        </div>
      </form>
    </Panel>
  )
}

function Compare({ kind, reviews }: { kind: string; reviews: Review[] }) {
  const [pick, setPick] = useState([reviews[0]?.periodEnd ?? '', reviews[1]?.periodEnd ?? ''])
  if (!reviews.length) return <div className="mt-14"><h2 className="mb-4 text-2xl">Past reviews</h2><Empty>Saved reviews appear here, so you can read two side by side.</Empty></div>
  return (
    <section className="mt-14" aria-labelledby="past"><h2 id="past" className="mb-5 text-2xl">Past reviews</h2>
      <div className="grid gap-6 lg:grid-cols-2">{[0, 1].map((i) => {
        const r = reviews.find((x) => x.periodEnd === pick[i])
        return (
          <div key={i}>
            <select className="field mb-5" aria-label={i ? 'Compare with' : 'Review'} value={pick[i]} onChange={(e) => setPick(pick.map((p, j) => (j === i ? e.target.value : p)))}><option value="">{i ? 'Compare with…' : 'Choose a review'}</option>{reviews.map((x) => <option key={x.id} value={x.periodEnd}>{name(kind, x.periodEnd)}</option>)}</select>
            {r && <dl className="grid gap-4">{([['From the data', r.summary], ['Accomplished', r.accomplished], ['Held back by', r.heldBack], ['Ahead or behind', r.aheadBehind], ['Priorities', r.priorities.join('\n')], ['To change', r.change]] as const).map(([k, v]) => v && <div key={k} className="border-t border-line pt-3"><dt className="text-muted">{k}</dt><dd className="whitespace-pre-line">{v}</dd></div>)}</dl>}
          </div>
        )
      })}</div>
    </section>
  )
}
