'use client'

import { useState } from 'react'
import { gateOpen, type OsSettings } from '@/lib/os/types'
import { saveCheckIn } from '@/server/actions'
import type { Habit } from '@/server/queries'
import { Icon } from '../icons'
import { Field, NumberInput, useAction } from './ui'

export interface CheckInData { habits: Habit[]; values: Record<string, number>; note: { win: string; blocker: string; focus: string } }

export function CheckInForm({ day, data, gates, onSaved }: { day: string; data: CheckInData; gates: OsSettings['gates']; onSaved?: () => void }) {
  const [values, setValues] = useState<Record<string, number | null>>(data.values)
  const [note, setNote] = useState(data.note)
  const { busy, run, error } = useAction()
  const set = (id: string, v: number | null) => setValues((x) => ({ ...x, [id]: v }))
  const locked = !gateOpen(gates.business)
  const changed = () => Object.fromEntries(Object.entries(values).filter(([id, v]) => v !== (data.values[id] ?? null)))

  return (
    <form onSubmit={async (e) => { e.preventDefault(); if (await run(() => saveCheckIn({ day, values: changed(), note }))) onSaved?.() }}>
      <p className="mb-5 text-muted">Fill in what you know. Anything left blank stays unreported and never counts against you.</p>
      <ul className="grid gap-x-8 sm:grid-cols-2">
        {data.habits.map((h) => {
          const off = h.gated && locked
          const v = values[h.id] ?? null
          return (
            <li key={h.id} className="flex min-h-16 items-center justify-between gap-4 border-b border-line py-2">
              <span id={`h-${h.id}`} className="leading-tight">{h.name}{h.unit && <span className="block text-[0.95rem] text-muted">{h.unit === '$' ? 'dollars' : h.unit}</span>}{off && <span className="flex items-center gap-1 text-[0.95rem] text-muted"><Icon name="lock" className="size-4" /> Needs authorization</span>}</span>
              {h.kind === 'check' ? (
                <span role="group" aria-labelledby={`h-${h.id}`} className="flex shrink-0 gap-1">
                  {([['Yes', 1], ['No', 0]] as const).map(([t, n]) => <button key={t} type="button" disabled={off} aria-pressed={v === n} onClick={() => set(h.id, v === n ? null : n)} className="min-h-11 min-w-13 rounded-lg border border-strong px-3 font-semibold transition-colors hover:border-accent disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent">{t}</button>)}
                </span>
              ) : <NumberInput aria-labelledby={`h-${h.id}`} min={0} max={h.max ?? undefined} disabled={off} placeholder="–" className="max-w-24 text-right" value={v} onChange={(n) => set(h.id, n)} />}
            </li>
          )
        })}
      </ul>
      <div className="mt-6 grid gap-4">
        <Field label="Today’s win">{(p) => <input {...p} className="field" maxLength={1000} value={note.win} onChange={(e) => setNote({ ...note, win: e.target.value })} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What got in the way">{(p) => <input {...p} className="field" maxLength={1000} value={note.blocker} onChange={(e) => setNote({ ...note, blocker: e.target.value })} />}</Field>
          <Field label="Tomorrow’s focus">{(p) => <input {...p} className="field" maxLength={1000} value={note.focus} onChange={(e) => setNote({ ...note, focus: e.target.value })} />}</Field>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 text-bad">{error}</p>}
      <button className="btn btn-primary mt-6 w-full sm:w-auto" disabled={busy}>{busy ? 'Saving…' : 'Save check-in'}</button>
    </form>
  )
}
