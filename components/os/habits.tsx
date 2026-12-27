'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { consistency, met, streak, type Entries } from '@/lib/os/calc'
import { addDays, formatDay, range } from '@/lib/os/dates'
import { amount } from '@/lib/os/format'
import type { OsSettings } from '@/lib/os/types'
import { archiveHabit, saveHabit } from '@/server/actions'
import type { Habit } from '@/server/queries'
import { Icon } from '../icons'
import { CheckInForm, type CheckInData } from './check-in'
import { DeleteButton, Dialog, Field, Head, NumberInput, Panel, useAction } from './ui'

interface Props { habits: Habit[]; byHabit: Record<string, Entries>; note: CheckInData['note']; day: string; today: string; from: string; gates: OsSettings['gates'] }

export function Habits({ habits, byHabit, note, day, today, from, gates }: Props) {
  const router = useRouter()
  const [edit, setEdit] = useState<Habit | 'new' | null>(null)
  const go = (d: string) => router.push(`/dashboard/habits/?day=${d}`, { scroll: false })
  const values = Object.fromEntries(Object.entries(byHabit).flatMap(([id, e]) => (e[day] === undefined ? [] : [[id, e[day]]])))
  return (
    <>
      <Head title="Daily habits"><button type="button" className="btn btn-line btn-small min-h-11" onClick={() => setEdit('new')}><Icon name="plus" /> New habit</button></Head>
      <Panel>
        <div className="mb-6 flex items-center justify-between gap-2 sm:justify-start">
          <button type="button" aria-label="Previous day" onClick={() => go(addDays(day, -1))} className="grid size-11 place-items-center rounded-lg border border-line hover:border-accent"><Icon name="left" /></button>
          <h2 className="px-3 text-center text-2xl">{day === today ? 'Today' : formatDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
          <button type="button" aria-label="Next day" disabled={day >= today} onClick={() => go(addDays(day, 1))} className="grid size-11 place-items-center rounded-lg border border-line hover:border-accent disabled:opacity-30"><Icon name="right" /></button>
          {day !== today && <button type="button" onClick={() => go(today)} className="link ml-3 py-2 max-sm:hidden">Back to today</button>}
        </div>
        <CheckInForm key={day} day={day} data={{ habits, values, note }} gates={gates} />
      </Panel>
      <h2 className="mb-2 mt-14 text-2xl">The last 20 weeks</h2>
      <p className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-muted">{([['bg-accent', 'Met'], ['bg-[color-mix(in_oklab,var(--accent)_38%,var(--surface))]', 'Reported, not met'], ['border border-strong', 'Not reported']] as const).map(([c, t]) => <span key={t} className="flex items-center gap-2"><span className={`size-3.5 rounded-[3px] ${c}`} />{t}</span>)}</p>
      <div className="grid gap-x-10 xl:grid-cols-2">{habits.map((h) => <Heat key={h.id} habit={h} entries={byHabit[h.id] ?? {}} from={from} today={today} onDay={go} onEdit={() => setEdit(h)} />)}</div>
      <Dialog open={edit !== null} onClose={() => setEdit(null)} title={edit === 'new' ? 'New habit' : 'Edit habit'}>{edit && <Editor habit={edit === 'new' ? undefined : edit} onDone={() => setEdit(null)} />}</Dialog>
    </>
  )
}

function Heat({ habit, entries, from, today, onDay, onEdit }: { habit: Habit; entries: Entries; from: string; today: string; onDay: (d: string) => void; onEdit: () => void }) {
  const month = consistency([habit], { [habit.id]: entries }, addDays(today, -29), today)
  const n = streak(habit, entries, today)
  const show = (v: number) => (habit.kind === 'check' ? (v ? 'yes' : 'no') : amount(v, habit.unit))
  return (
    <section className="border-t border-line py-6" aria-label={habit.name}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div><h3 className="text-xl">{habit.name}</h3><p className="text-[0.95rem] text-muted">{n} met in a row. {month.score === null ? 'Nothing reported in 30 days.' : `${Math.round(month.score * 100)}% of ${month.reported} days reported this month.`}</p></div>
        <button type="button" onClick={onEdit} aria-label={`Edit ${habit.name}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:text-accent"><Icon name="edit" className="size-4" /></button>
      </div>
      <div className="grid auto-cols-fr grid-flow-col grid-rows-7 gap-[3px]">
        {range(from, addDays(from, 139)).map((d) => {
          const v = entries[d]
          const label = `${formatDay(d, { weekday: 'short', month: 'short', day: 'numeric' })}: ${v === undefined ? 'not reported' : show(v)}`
          return d > today ? <span key={d} /> : <button key={d} type="button" tabIndex={-1} title={label} aria-label={label} onClick={() => { onDay(d); scrollTo({ top: 0 }) }} className={`aspect-square min-w-0 rounded-[3px] outline-offset-1 hover:outline-2 hover:outline-ink ${v === undefined ? 'border border-line' : met(habit, v) ? 'bg-accent' : 'bg-[color-mix(in_oklab,var(--accent)_38%,var(--surface))]'}`} />
        })}
      </div>
    </section>
  )
}

function Editor({ habit, onDone }: { habit?: Habit; onDone: () => void }) {
  const [f, setF] = useState({ name: habit?.name ?? '', kind: habit?.kind ?? ('check' as const), unit: habit?.unit ?? '', target: habit?.target ?? 1, gated: habit?.gated ?? false })
  const { busy, run, error } = useAction()
  return (
    <form className="grid gap-5" onSubmit={async (e) => { e.preventDefault(); if (await run(() => saveHabit({ ...f, id: habit?.id }))) onDone() }}>
      <Field label="Habit">{(p) => <input {...p} className="field" required maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
      <Field label="How you’ll log it">{(p) => <select {...p} className="field" disabled={Boolean(habit)} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as 'check' | 'number' })}><option value="check">Yes or no</option><option value="number">A number</option></select>}</Field>
      {f.kind === 'number' && <div className="grid gap-5 sm:grid-cols-2"><Field label="Met at or above">{(p) => <NumberInput {...p} required min={0.1} max={habit?.max ?? undefined} value={f.target} onChange={(n) => setF({ ...f, target: n ?? 0 })} />}</Field><Field label="Unit">{(p) => <input {...p} className="field" maxLength={20} placeholder="minutes" value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} />}</Field></div>}
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-[var(--accent)]" checked={f.gated} onChange={(e) => setF({ ...f, gated: e.target.checked })} /> Lock this until business authorization is confirmed</label>
      {error && <p role="alert" className="text-bad">{error}</p>}
      <div className="flex items-center justify-between gap-3"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save habit'}</button>{habit && <DeleteButton label="Archive" busy={busy} onDelete={async () => { if (await run(() => archiveHabit({ id: habit.id }))) onDone() }} />}</div>
    </form>
  )
}
