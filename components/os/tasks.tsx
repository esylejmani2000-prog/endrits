'use client'

import { useState } from 'react'
import { formatDay } from '@/lib/os/dates'
import { deleteStep, saveStep, toggleStep } from '@/server/actions'
import type { Step } from '@/server/queries'
import { Icon } from '../icons'
import { useAction } from './ui'

export function StepRow({ step, today }: { step: Step; today: string }) {
  const { busy, run } = useAction()
  const late = !step.done && step.due && step.due < today
  return (
    <li className="group flex items-center gap-1 border-t border-line first:border-0">
      <label className="flex min-h-12 grow cursor-pointer items-center gap-3 py-2">
        <input type="checkbox" checked={step.done} disabled={busy} onChange={(e) => run(() => toggleStep({ id: step.id, done: e.target.checked }))} className="size-5 shrink-0 accent-[var(--accent)]" />
        <span className={step.done ? 'text-muted line-through' : ''}>{step.title}</span>
        {step.due && <span className={`ml-auto whitespace-nowrap pl-3 text-[0.95rem] ${late ? 'text-warn' : 'text-muted'}`}>{late ? `Overdue, ${formatDay(step.due)}` : step.due === today ? 'Today' : formatDay(step.due)}</span>}
      </label>
      <button type="button" disabled={busy} onClick={() => run(() => deleteStep({ id: step.id }))} aria-label={`Delete ${step.title}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted opacity-60 hover:text-bad hover:opacity-100"><Icon name="trash" className="size-4" /></button>
    </li>
  )
}
export function AddStep({ goalId, kind, due, label }: { goalId: string | null; kind: 'task' | 'milestone'; due: string; label: string }) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(due)
  const { busy, run } = useAction()
  return (
    <form className="mt-4 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (title.trim() && await run(() => saveStep({ goalId, kind, title, due: date }))) setTitle('') }}>
      <input className="field min-w-40 flex-1" aria-label={label} placeholder={label} required value={title} maxLength={300} onChange={(e) => setTitle(e.target.value)} />
      <input className="field w-auto" type="date" aria-label="Due date" value={date} onChange={(e) => setDate(e.target.value)} />
      <button className="btn btn-line" disabled={busy}>Add</button>
    </form>
  )
}
export function TaskList({ tasks, today }: { tasks: Step[]; today: string }) {
  const sorted = [...tasks].sort((a, b) => Number(a.done) - Number(b.done))
  return <>{sorted.length ? <ul>{sorted.map((t) => <StepRow key={t.id} step={t} today={today} />)}</ul> : <p className="text-muted">Nothing planned for today. What would make today count?</p>}<AddStep goalId={null} kind="task" due={today} label="Add a task" /></>
}
