'use client'

import Link from 'next/link'
import { useState } from 'react'
import { formatDay } from '@/lib/os/dates'
import { gateReason, KINDS, type OsSettings, type RecordKind } from '@/lib/os/types'
import { deleteItem, saveItem } from '@/server/actions'
import { amount } from '@/lib/os/format'
import type { Item } from '@/server/queries'
import { Icon } from '../icons'
import { Bar, DeleteButton, Dialog, Empty, Field, NumberInput, Tabs, useAction } from './ui'

interface Props { kinds: RecordKind[]; items: Item[]; gates: OsSettings['gates']; today: string }

export function Records({ kinds, items, gates, today }: Props) {
  const [kind, setKind] = useState(kinds[0])
  const [edit, setEdit] = useState<Item | 'new' | null>(null)
  const spec = KINDS[kind]
  const locked = spec.gate?.stages === '*' ? gateReason(kind, spec.stages[0], gates) : null
  const mine = items.filter((i) => i.kind === kind)
  const groups = [...spec.stages].filter((s) => mine.some((i) => i.stage === s))
  if (kind === 'feature') groups.reverse()
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3"><Tabs label="Section" value={kind} items={kinds.map((k) => ({ id: k, label: KINDS[k].title }))} onChange={setKind} />{!locked && <button type="button" className="btn btn-line btn-small min-h-11" onClick={() => setEdit('new')}><Icon name="plus" /> Add {spec.one}</button>}</div>
      {locked ? <div className="flex gap-4 rounded-xl border border-dashed border-strong p-6"><Icon name="lock" className="mt-1 size-5 text-warn" /><div><p className="font-semibold">{spec.title} are locked</p><p className="mt-1 text-muted">{locked}</p><p className="mt-3"><Link href="/dashboard/settings/#gates" className="link">Open settings</Link></p></div></div>
        : !mine.length ? <Empty action={<button type="button" className="btn btn-primary btn-small" onClick={() => setEdit('new')}>Add {spec.one}</button>}>{spec.empty}</Empty>
          : <div className="grid gap-10">{groups.map((s) => <section key={s} aria-label={s}><h2 className="mb-2 text-2xl">{s} <span className="figure text-lg text-muted">{mine.filter((i) => i.stage === s).length}</span></h2><ul>{mine.filter((i) => i.stage === s).map((i) => {
            const done = spec.done.includes(i.stage)
            const ratio = i.amount !== null && i.target ? Math.min(1, i.amount / i.target) : null
            const fmt = (n: number) => amount(n, spec.money ? '$' : '')
            return <li key={i.id} className="border-t border-line"><button type="button" onClick={() => setEdit(i)} className="grid w-full items-center gap-x-6 gap-y-2 rounded-lg px-2 py-4 text-left transition-colors hover:bg-wash md:grid-cols-[minmax(0,1fr)_12rem_9rem]"><span><span className="text-lg leading-snug">{i.title}</span><span className="block text-[0.95rem] text-muted">{i.subtitle}{i.priority === 1 && !done && `${i.subtitle ? ', ' : ''}high priority`}</span></span><span>{ratio !== null && <><span className="mb-1.5 block text-[0.95rem] tabular-nums text-muted">{fmt(i.amount!)} of {fmt(i.target!)}</span><Bar value={ratio} label={i.title} /></>}</span><span className={`md:text-right ${i.due && i.due < today && !done ? 'text-warn' : 'text-muted'}`}>{i.due && formatDay(i.due)}{i.due && i.due < today && !done && ', overdue'}</span></button></li>
          })}</ul></section>)}</div>}
      <Dialog open={edit !== null} onClose={() => setEdit(null)} title={edit === 'new' ? `Add ${spec.one}` : `Edit ${spec.one}`}>{edit && <Editor kind={kind} item={edit === 'new' ? undefined : edit} gates={gates} onDone={() => setEdit(null)} />}</Dialog>
    </>
  )
}

function Editor({ kind, item, gates, onDone }: { kind: RecordKind; item?: Item; gates: OsSettings['gates']; onDone: () => void }) {
  const spec = KINDS[kind]
  const [f, setF] = useState({ title: item?.title ?? '', subtitle: item?.subtitle ?? '', stage: item?.stage ?? spec.stages[0], priority: item?.priority ?? 2, amount: item?.amount ?? null, target: item?.target ?? null, due: item?.due ?? '', url: item?.url ?? '', notes: item?.notes ?? '' })
  const { busy, run, error } = useAction()
  const note = gateReason(kind, f.stage, gates)
  return (
    <form className="grid gap-5" onSubmit={async (e) => { e.preventDefault(); if (await run(() => saveItem({ ...f, id: item?.id, kind }))) onDone() }}>
      <Field label={spec.titleLabel}>{(p) => <input {...p} className="field" required maxLength={300} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field>
      <Field label={spec.subtitleLabel}>{(p) => <input {...p} className="field" maxLength={200} value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} />}</Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Stage">{(p) => <select {...p} className="field" value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value })}>{spec.stages.map((s) => <option key={s}>{s}</option>)}</select>}</Field>
        <Field label="Priority">{(p) => <select {...p} className="field" value={f.priority} onChange={(e) => setF({ ...f, priority: Number(e.target.value) })}><option value={1}>High</option><option value={2}>Normal</option><option value={3}>Low</option></select>}</Field>
        {spec.amountLabel && <Field label={spec.amountLabel}>{(p) => <NumberInput {...p} min={0} value={f.amount} onChange={(n) => setF({ ...f, amount: n })} />}</Field>}
        {spec.targetLabel && <Field label={spec.targetLabel}>{(p) => <NumberInput {...p} min={0} value={f.target} onChange={(n) => setF({ ...f, target: n })} />}</Field>}
        <Field label={spec.dueLabel}>{(p) => <input {...p} type="date" className="field" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} />}</Field>
        <Field label="Link">{(p) => <input {...p} type="url" className="field" placeholder="https://" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} />}</Field>
      </div>
      <Field label="Notes">{(p) => <textarea {...p} className="field" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />}</Field>
      {(error || note) && <p role="alert" className="text-bad">{error || note}</p>}
      <div className="flex items-center justify-between gap-3"><button className="btn btn-primary" disabled={busy || Boolean(note)}>{busy ? 'Saving…' : 'Save'}</button>{item && <DeleteButton busy={busy} onDelete={async () => { if (await run(() => deleteItem({ id: item.id }))) onDone() }} />}</div>
    </form>
  )
}
