'use client'

import { useState } from 'react'
import { formatDay } from '@/lib/os/dates'
import { deleteEntry, saveEntry } from '@/server/actions'
import type { Entry } from '@/server/queries'
import { Icon } from '../icons'
import { DeleteButton, Empty, Field, Head, useAction } from './ui'

export function Journal({ entries, today }: { entries: Entry[]; today: string }) {
  const [edit, setEdit] = useState<string | null>(null)
  const [find, setFind] = useState('')
  const shown = entries.filter((e) => `${e.title} ${e.body}`.toLowerCase().includes(find.toLowerCase()))
  return (
    <div className="mx-auto max-w-3xl">
      <Head title="Journal"><button type="button" className="btn btn-line btn-small min-h-11" onClick={() => setEdit('new')}><Icon name="plus" /> New entry</button></Head>
      {edit === 'new' && <div className="mb-10"><Editor today={today} onDone={() => setEdit(null)} /></div>}
      {entries.length > 3 && <input type="search" className="field mb-6" aria-label="Search your journal" placeholder="Search your journal" value={find} onChange={(e) => setFind(e.target.value)} />}
      {!entries.length && edit !== 'new' && <Empty action={<button type="button" className="btn btn-primary btn-small" onClick={() => setEdit('new')}>Write the first entry</button>}>A private place to think. Entries stay in your database and never go to the spreadsheet.</Empty>}
      {entries.length > 0 && !shown.length && <p className="text-muted">No entry mentions “{find}”.</p>}
      <ul>{shown.map((e) => <li key={e.id} className="border-t border-line py-8">{edit === e.id ? <Editor entry={e} today={today} onDone={() => setEdit(null)} /> : (
        <article><div className="flex items-start justify-between gap-4"><div><time dateTime={e.day} className="text-muted">{formatDay(e.day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</time>{e.title && <h2 className="mt-1 text-2xl">{e.title}</h2>}</div><button type="button" aria-label={`Edit entry from ${formatDay(e.day)}`} onClick={() => setEdit(e.id)} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:text-accent"><Icon name="edit" className="size-4" /></button></div><p className="mt-3 whitespace-pre-wrap text-lg leading-relaxed">{e.body}</p></article>)}</li>)}</ul>
    </div>
  )
}
function Editor({ entry, today, onDone }: { entry?: Entry; today: string; onDone: () => void }) {
  const [f, setF] = useState({ day: entry?.day ?? today, title: entry?.title ?? '', body: entry?.body ?? '' })
  const { busy, run, error } = useAction()
  return (
    <form className="grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-7" onSubmit={async (e) => { e.preventDefault(); if (await run(() => saveEntry({ ...f, id: entry?.id }))) onDone() }}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]"><Field label="Title (optional)">{(p) => <input {...p} className="field" maxLength={200} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field><Field label="Date">{(p) => <input {...p} type="date" required className="field" value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} />}</Field></div>
      <Field label="Entry">{(p) => <textarea {...p} className="field min-h-64 text-lg leading-relaxed" required value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />}</Field>
      {error && <p role="alert" className="text-bad">{error}</p>}
      <div className="flex flex-wrap items-center gap-3"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save entry'}</button><button type="button" className="btn" onClick={onDone}>Cancel</button>{entry && <span className="ml-auto"><DeleteButton busy={busy} onDelete={async () => { if (await run(() => deleteEntry({ id: entry.id }))) onDone() }} /></span>}</div>
    </form>
  )
}
