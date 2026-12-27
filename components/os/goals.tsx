'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { pace, STATUS_LABEL, type Status } from '@/lib/os/calc'
import { archiveGoal, deleteDoc, reorderGoals, saveDoc, saveGoal } from '@/server/actions'
import { amount } from '@/lib/os/format'
import type { Goal, Step } from '@/server/queries'
import { Icon } from '../icons'
import { TrendChart } from './charts'
import { AddStep, StepRow } from './tasks'
import { Bar, Dialog, Empty, Field, Head, NumberInput, Tabs, useAction } from './ui'

interface Pillar { id: string; name: string }
interface Props {
  goals: Goal[]; steps: Step[]; docs: { id: string; goalId: string; label: string; url: string }[]; history: { goalId: string; day: string; actual: number }[]
  pillars: Pillar[]; year: number; quarter: number; elapsed: number; today: string; archived: boolean; status: string
}
const tone: Record<Status, string> = { achieved: 'text-good', 'in-progress': 'text-ink', blocked: 'text-bad', deferred: 'text-warn', 'not-reported': 'text-muted' }
const plain = (n: number, unit: string) => amount(n, unit === '$' || unit === '%' ? unit : '')

export function Goals(p: Props) {
  const router = useRouter()
  const [open, setOpen] = useState<string | null>(null)
  const [pillar, setPillar] = useState('all')
  const [status, setStatus] = useState(p.status)
  const { busy, run } = useAction()
  const shown = p.goals.filter((g) => (pillar === 'all' || g.pillarId === pillar) && (status === 'all' || g.status === status))
  const majors = shown.filter((g) => g.major)
  const rest = shown.filter((g) => !g.major)
  const goal = p.goals.find((g) => g.id === open)

  const move = (g: Goal, by: number) => {
    const group = (g.major ? majors : rest).map((x) => x.id)
    const i = group.indexOf(g.id)
    const j = i + by
    if (j < 0 || j >= group.length) return
    ;[group[i], group[j]] = [group[j], group[i]]
    const ids = p.goals.map((x) => x.id)
    const spots = group.map((x) => ids.indexOf(x)).sort((a, b) => a - b)
    for (const [k, at] of spots.entries()) ids[at] = group[k]
    void run(() => reorderGoals({ ids }))
  }
  const row = (g: Goal, i: number, list: Goal[]) => {
    const speed = pace(g.progress, p.elapsed)
    return (
      <li key={g.id} className="flex items-stretch gap-1 border-t border-line">
        <button type="button" onClick={() => setOpen(g.id)} className="grid grow grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 rounded-lg px-2 py-4 text-left transition-colors hover:bg-wash md:grid-cols-[minmax(0,1fr)_9rem_8rem]">
          <span className="min-w-0"><span className="block text-lg leading-snug">{g.title}</span><span className="text-[0.95rem] text-muted">{g.pillar}{g.nextAction && `. Next: ${g.nextAction}`}</span></span>
          <span className="hidden text-right tabular-nums md:block">{g.actual === null ? <span className="text-muted">Target {g.target === null ? 'not set' : amount(g.target, g.unit)}</span> : <>{plain(g.actual, g.unit)}<span className="text-muted"> / {g.target === null ? '–' : amount(g.target, g.unit)}</span></>}</span>
          <span className={`text-right ${tone[g.status]}`}><span className="block font-semibold">{STATUS_LABEL[g.status]}</span>{speed && speed !== 'on-pace' && g.status === 'in-progress' && <span className="text-[0.95rem] text-muted">{speed} of pace</span>}</span>
          <span className="col-span-full"><Bar value={g.progress} label={`${g.title} progress`} /></span>
        </button>
        {!p.archived && <span className="grid content-center">
          <button type="button" disabled={busy || i === 0} onClick={() => move(g, -1)} aria-label={`Move ${g.title} up`} className="grid size-9 place-items-center rounded text-muted hover:text-accent disabled:opacity-25"><Icon name="up" className="size-4" /></button>
          <button type="button" disabled={busy || i === list.length - 1} onClick={() => move(g, 1)} aria-label={`Move ${g.title} down`} className="grid size-9 place-items-center rounded text-muted hover:text-accent disabled:opacity-25"><Icon name="chevron" className="size-4" /></button>
        </span>}
      </li>
    )
  }
  return (
    <>
      <Head title="Quarterly goals"><Tabs label="Quarter" value={p.quarter} items={[1, 2, 3, 4].map((q) => ({ id: q, label: `Q${q}` }))} onChange={(q) => router.push(`/dashboard/goals/?q=${q}`)} /><button type="button" className="btn btn-line btn-small min-h-11" onClick={() => setOpen('new')}><Icon name="plus" /> New goal</button></Head>
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <select className="field w-auto" aria-label="Pillar" value={pillar} onChange={(e) => setPillar(e.target.value)}><option value="all">All pillars</option>{p.pillars.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select className="field w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Any status</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button type="button" className="link ml-auto py-2" onClick={() => router.push(`/dashboard/goals/?q=${p.quarter}${p.archived ? '' : '&archived=1'}`)}>{p.archived ? 'Back to current goals' : 'Archived goals'}</button>
      </div>
      {!shown.length ? <Empty action={p.goals.length ? <button type="button" className="btn btn-line btn-small" onClick={() => { setPillar('all'); setStatus('all') }}>Clear filters</button> : !p.archived && <button type="button" className="btn btn-primary btn-small" onClick={() => setOpen('new')}>Create the first goal</button>}>{p.archived ? 'Nothing is archived for this quarter.' : p.goals.length ? 'No goals match these filters.' : `No goals for Q${p.quarter} yet.`}</Empty> : (
        <div className="grid gap-12">
          {majors.length > 0 && <section aria-labelledby="major"><h2 id="major" className="mb-3 text-2xl">Major outcomes</h2><ul>{majors.map(row)}</ul></section>}
          {rest.length > 0 && <section aria-labelledby="support"><h2 id="support" className="mb-3 text-2xl">{majors.length ? 'Supporting goals' : p.archived ? 'Archived' : 'Goals'}</h2><ul>{rest.map(row)}</ul></section>}
        </div>
      )}
      <Dialog open={open !== null} onClose={() => setOpen(null)} title={open === 'new' ? 'New goal' : (goal?.title ?? 'Goal')} wide>
        {open === 'new' ? <Editor {...p} onDone={() => setOpen(null)} /> : goal && <Editor key={goal.id} {...p} goal={goal} onDone={() => setOpen(null)} />}
      </Dialog>
    </>
  )
}

function Editor({ goal, pillars, year, quarter, steps, docs, history, today, onDone }: Props & { goal?: Goal; onDone: () => void }) {
  const [f, setF] = useState({
    title: goal?.title ?? '', pillarId: goal?.pillarId ?? pillars[0]?.id ?? '', target: goal?.target ?? null, unit: goal?.unit ?? '', actual: goal?.actual ?? null, major: goal?.major ?? false,
    deadline: goal?.deadline ?? '', override: goal?.override ?? null, nextAction: goal?.nextAction ?? '', notes: goal?.notes ?? '', obstacles: goal?.obstacles ?? '',
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  /** Percentages are stored as fractions, so numbers already typed are converted when the unit changes. */
  const setUnit = (unit: string) => setF((x) => {
    const by = unit.trim() === '%' && x.unit.trim() !== '%' ? 0.01 : unit.trim() !== '%' && x.unit.trim() === '%' ? 100 : 1
    const fix = (n: number | null) => (n === null ? null : Math.round(n * by * 1e6) / 1e6)
    return { ...x, unit, target: fix(x.target), actual: fix(x.actual) }
  })
  const { busy, run, error } = useAction()
  const fromSheet = Boolean(goal?.externalId)
  const pct = f.unit.trim() === '%'
  const scale = (n: number | null) => (n === null ? null : pct ? Math.round(n * 1000) / 10 : n)
  const unscale = (n: number | null) => (n === null ? null : pct ? n / 100 : n)
  const mine = useMemo(() => ({ steps: steps.filter((s) => s.goalId === goal?.id), docs: docs.filter((d) => d.goalId === goal?.id), history: history.filter((h) => h.goalId === goal?.id) }), [steps, docs, history, goal])
  const [doc, setDoc] = useState({ label: '', url: '' })
  return (
    <>
      <form className="grid gap-5" onSubmit={async (e) => { e.preventDefault(); if (await run(() => saveGoal({ ...f, id: goal?.id, year, quarter }))) onDone() }}>
        <Field label="Goal">{(p) => <input {...p} className="field" required maxLength={300} value={f.title} onChange={(e) => set('title', e.target.value)} />}</Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Actual" hint={goal?.derived ? 'Calculated by your sheet from daily logs.' : 'Blank means not reported.'}>{(p) => <NumberInput {...p} disabled={goal?.derived} value={scale(f.actual)} onChange={(n) => set('actual', unscale(n))} />}</Field>
          <Field label="Target">{(p) => <NumberInput {...p} value={scale(f.target)} onChange={(n) => set('target', unscale(n))} />}</Field>
          <Field label="Unit" hint={fromSheet ? 'Set in your sheet.' : 'Days, $, %, books…'}>{(p) => <input {...p} className="field" maxLength={40} disabled={fromSheet} value={f.unit} onChange={(e) => setUnit(e.target.value)} />}</Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Pillar">{(p) => <select {...p} className="field" disabled={fromSheet} value={f.pillarId} onChange={(e) => set('pillarId', e.target.value)}>{pillars.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</Field>
          <Field label="Status">{(p) => <select {...p} className="field" value={f.override ?? ''} onChange={(e) => set('override', (e.target.value || null) as typeof f.override)}><option value="">From progress</option><option value="blocked">Blocked</option><option value="deferred">Deferred</option></select>}</Field>
          <Field label="Deadline">{(p) => <input {...p} type="date" className="field" value={f.deadline} onChange={(e) => set('deadline', e.target.value)} />}</Field>
        </div>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-[var(--accent)]" checked={f.major} onChange={(e) => set('major', e.target.checked)} /> One of this quarter’s three major outcomes</label>
        <Field label="Next action">{(p) => <input {...p} className="field" value={f.nextAction} onChange={(e) => set('nextAction', e.target.value)} />}</Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Notes">{(p) => <textarea {...p} className="field" value={f.notes} onChange={(e) => set('notes', e.target.value)} />}</Field>
          <Field label="Obstacles">{(p) => <textarea {...p} className="field" value={f.obstacles} onChange={(e) => set('obstacles', e.target.value)} />}</Field>
        </div>
        {error && <p role="alert" className="text-bad">{error}</p>}
        <div className="flex flex-wrap items-center gap-3"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : goal ? 'Save goal' : 'Create goal'}</button>
          {goal && <button type="button" className="btn btn-small ml-auto text-muted" disabled={busy} onClick={async () => { if (await run(() => archiveGoal({ id: goal.id, archived: !goal.archived }))) onDone() }}><Icon name="archive" className="size-4" /> {goal.archived ? 'Restore' : 'Archive'}</button>}</div>
      </form>
      {goal && <div className="mt-10 grid gap-10 border-t border-line pt-8">
        {mine.history.length > 1 && <section><h3 className="mb-3 text-xl">Progress over time</h3><TrendChart data={mine.history} unit={goal.unit} target={goal.target} /></section>}
        <div className="grid gap-10 md:grid-cols-2">{(['milestone', 'task'] as const).map((k) => <section key={k}><h3 className="mb-2 text-xl">{k === 'milestone' ? 'Monthly milestones' : 'Tasks'}</h3><ul>{mine.steps.filter((s) => s.kind === k).map((s) => <StepRow key={s.id} step={s} today={today} />)}</ul><AddStep goalId={goal.id} kind={k} due="" label={`Add a ${k}`} /></section>)}</div>
        <section><h3 className="mb-2 text-xl">Supporting documents</h3>
          <ul>{mine.docs.map((d) => <li key={d.id} className="flex items-center justify-between border-t border-line py-1"><a href={d.url} target="_blank" rel="noopener noreferrer" className="link py-2">{d.label}</a><button type="button" aria-label={`Remove ${d.label}`} className="grid size-11 place-items-center text-muted hover:text-bad" onClick={() => run(() => deleteDoc({ id: d.id }))}><Icon name="trash" className="size-4" /></button></li>)}</ul>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (await run(() => saveDoc({ goalId: goal.id, ...doc }))) setDoc({ label: '', url: '' }) }}><input className="field min-w-36 flex-1" aria-label="Document name" placeholder="Name" required value={doc.label} onChange={(e) => setDoc({ ...doc, label: e.target.value })} /><input className="field min-w-48 flex-[2]" type="url" aria-label="Document link" placeholder="https://" required value={doc.url} onChange={(e) => setDoc({ ...doc, url: e.target.value })} /><button className="btn btn-line" disabled={busy}>Link</button></form>
        </section>
      </div>}
    </>
  )
}
