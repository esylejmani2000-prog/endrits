'use client'

import { useState } from 'react'
import { SITE_FIELDS, type Site } from '@/content/site'
import { GATE_STATES, type GateState, type OsSettings } from '@/lib/os/types'
import { beginFresh, markRead, renamePillar, runSync, saveSettings, saveSite, useSampleData as reloadSample } from '@/server/actions'
import type { SyncInfo } from './shell'
import { DeleteButton, Field, Head, Panel, useAction } from './ui'

interface Props {
  settings: OsSettings; sync: SyncInfo; pillars: { id: string; name: string }[]; site: Site; email: boolean; robot: string | null
  messages: { id: string; name: string; email: string; message: string; read: boolean; at: string }[]; missing: { name: string; items: string[] }[]
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const stamp = (iso: string) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export function Settings(p: Props) {
  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <Head title="Settings" />
      <Sheet {...p} />
      <Rules {...p} />
      <Panel title="Pillars"><p className="mb-4 text-muted">{p.sync.configured ? 'Names come from your sheet. Rename them there to keep both in step.' : 'Rename these to match how you think about your year.'}</p><ul className="grid gap-3 sm:grid-cols-2">{p.pillars.map((x) => <Pillar key={x.id} {...x} />)}</ul></Panel>
      <PublicSite {...p} />
      <Panel title="Messages from the site">{p.messages.length ? <ul>{p.messages.map((m) => <Message key={m.id} {...m} />)}</ul> : <p className="text-muted">Messages sent through the contact form appear here.</p>}</Panel>
    </div>
  )
}

function Sheet({ settings, sync, robot }: Props) {
  const { busy, run } = useAction()
  const sample = settings.mode === 'sample'
  return (
    <div id="sheet" className="scroll-mt-20"><Panel title="Google Sheet">
      {sync.configured ? (
        <>
          <p>{sync.goodAt ? <>Last synced <time dateTime={sync.goodAt} suppressHydrationWarning>{stamp(sync.goodAt)}</time>.</> : 'Connected, and ready for its first sync.'}{sync.pending > 0 && ` ${sync.pending} edits are waiting to be sent.`}</p>
          {sync.last && <p className={`mt-2 ${sync.last.ok === false ? 'text-bad' : 'text-muted'}`}>{sync.last.message}</p>}
          <p className="mt-3 text-muted">Your sheet stays the source of truth. Edits here are written to the matching cells, and cells with formulas are never changed.{sample && ' The first sync replaces the sample data.'}</p>
          <button type="button" className="btn btn-primary mt-5" disabled={busy} onClick={() => run(() => runSync({}))}>{busy ? 'Syncing…' : sample ? 'Import my sheet' : 'Sync now'}</button>
        </>
      ) : (
        <>
          <p className="text-muted">The README explains each step.</p>
          <ol className="mt-4 grid list-decimal gap-2 pl-5 marker:text-accent">
            <li>In Google Cloud, enable the Google Sheets API and create a service account with a JSON key.</li>
            <li>Share your sheet with {robot ?? 'the service account’s email address'} as an Editor.</li>
            <li>Add <code className="break-all">GOOGLE_SHEET_ID</code>, <code className="break-all">GOOGLE_SERVICE_ACCOUNT_EMAIL</code> and <code className="break-all">GOOGLE_SERVICE_ACCOUNT_KEY</code> to your host, then redeploy.</li>
          </ol>
        </>
      )}
      {sample && <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-line pt-5"><p className="mr-auto text-muted">Not using a sheet?</p><button type="button" disabled={busy} className="btn btn-small btn-line" onClick={() => run(() => reloadSample({}))}>Reload sample data</button><DeleteButton label="Clear the sample and start fresh" busy={busy} onDelete={() => run(() => beginFresh({}))} /></div>}
    </Panel></div>
  )
}

function Rules({ settings, email }: Props) {
  const [f, setF] = useState({ timeZone: settings.timeZone, gates: settings.gates, reminders: settings.reminders })
  const { busy, run, error } = useAction()
  return (
    <div id="gates" className="scroll-mt-20"><Panel title="Authorization, reminders and time">
      <form className="grid gap-6" onSubmit={(e) => { e.preventDefault(); void run(() => saveSettings(f)) }}>
        <p className="text-muted">Customer contacts, revenue and gated habits stay locked until business authorization is confirmed. An application can be marked accepted only once employment authorization is. This records your status; it isn’t legal advice.</p>
        <div className="grid gap-5 sm:grid-cols-2">{(['business', 'employment'] as const).map((g) => <Field key={g} label={g === 'business' ? 'Business activity' : 'New employment'}>{(p) => <select {...p} className="field" value={f.gates[g]} onChange={(e) => setF({ ...f, gates: { ...f.gates, [g]: e.target.value as GateState } })}>{GATE_STATES.map((s) => <option key={s}>{s}</option>)}</select>}</Field>)}</div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Email reminders" hint={email ? 'Sent only when nothing is logged yet.' : 'Needs RESEND_API_KEY and EMAIL_FROM.'}>{(p) => <select {...p} className="field" value={f.reminders.cadence} onChange={(e) => setF({ ...f, reminders: { ...f.reminders, cadence: e.target.value as 'off' | 'daily' | 'weekly' } })}><option value="off">Off</option><option value="daily">Daily check-in</option><option value="weekly">Weekly review</option></select>}</Field>
          {f.reminders.cadence === 'weekly' && <Field label="On">{(p) => <select {...p} className="field" value={f.reminders.weekday} onChange={(e) => setF({ ...f, reminders: { ...f.reminders, weekday: Number(e.target.value) } })}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>}</Field>}
          <Field label="Time zone">{(p) => <input {...p} className="field" list="zones" value={f.timeZone} onChange={(e) => setF({ ...f, timeZone: e.target.value })} />}</Field>
          <datalist id="zones">{['America/Chicago', 'America/New_York', 'America/Los_Angeles', 'Europe/Belgrade', 'Europe/London', 'Asia/Tokyo'].map((z) => <option key={z} value={z} />)}</datalist>
        </div>
        {error && <p role="alert" className="text-bad">{error}</p>}
        <button className="btn btn-primary justify-self-start" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </Panel></div>
  )
}

function Pillar({ id, name }: { id: string; name: string }) {
  const [v, setV] = useState(name)
  const { busy, run } = useAction()
  return <li><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(() => renamePillar({ id, name: v })) }}><input className="field" aria-label={`Pillar ${name}`} maxLength={80} value={v} onChange={(e) => setV(e.target.value)} />{v !== name && <button className="btn btn-line" disabled={busy}>Save</button>}</form></li>
}

const LABELS: Record<keyof Site, string> = { headline: 'Headline', intro: 'Introduction', now: 'What you’re doing now', email: 'Email', linkedin: 'LinkedIn', github: 'GitHub', resume: 'Résumé' }
function PublicSite({ site, missing }: Props) {
  const [f, setF] = useState(site)
  const { busy, run, error } = useAction()
  return (
    <Panel title="Public site">
      <form className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void run(() => saveSite(f)) }}>
        <p className="text-muted">Changes appear on the public pages right away. Clear a field to go back to the original text.</p>
        {(Object.keys(SITE_FIELDS) as (keyof Site)[]).map((k) => <Field key={k} label={LABELS[k]} hint={k === 'headline' ? 'Each sentence gets its own line.' : k === 'resume' ? 'A file in the site’s public folder, or a full link.' : undefined}>{(p) => (k === 'intro' || k === 'now' ? <textarea {...p} className="field" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /> : <input {...p} className="field" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}</Field>)}
        {error && <p role="alert" className="text-bad">{error}</p>}
        <button className="btn btn-primary justify-self-start" disabled={busy}>{busy ? 'Publishing…' : 'Update public site'}</button>
      </form>
      <div className="mt-8 border-t border-line pt-6"><h3 className="text-xl">Still needed from you</h3><p className="mt-1 text-muted">These gaps are left out of the public pages rather than filled with guesses.</p><ul className="mt-3 grid gap-3">{missing.map((m) => <li key={m.name}><b>{m.name}</b><ul className="text-muted">{m.items.map((i) => <li key={i}>{i}</li>)}</ul></li>)}</ul></div>
    </Panel>
  )
}

function Message(m: Props['messages'][number]) {
  const { run } = useAction()
  return <li className="border-t border-line py-5 first:border-0 first:pt-0"><p className="flex flex-wrap items-baseline justify-between gap-2"><span className={m.read ? '' : 'font-semibold'}>{m.name}, <a href={`mailto:${m.email}`} className="link">{m.email}</a></span><time dateTime={m.at} className="text-muted" suppressHydrationWarning>{stamp(m.at)}</time></p><p className="mt-2 whitespace-pre-wrap">{m.message}</p>{!m.read && <button type="button" className="link mt-2 py-1" onClick={() => run(() => markRead({ id: m.id }))}>Mark as read</button>}</li>
}
