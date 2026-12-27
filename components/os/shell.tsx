'use client'

import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { formatDay } from '@/lib/os/dates'
import type { OsSettings } from '@/lib/os/types'
import { runSync } from '@/server/actions'
import { Icon, type IconName } from '../icons'
import { Symbol } from '../logo'
import { ThemeToggle } from '../theme-toggle'
import { CheckInForm, type CheckInData } from './check-in'
import { Dialog, ToastProvider, useAction } from './ui'

export interface SyncInfo { configured: boolean; pending: number; last: { ok: boolean | null; message: string; at: string } | null; goodAt: string | null }
interface Props { settings: OsSettings; today: string; sync: SyncInfo; email: string; checkIn: CheckInData; children: ReactNode }

const nav: { href: string; label: string; icon: IconName }[] = [
  { href: '/dashboard/', label: 'Overview', icon: 'grid' }, { href: '/dashboard/goals/', label: 'Quarterly goals', icon: 'target' }, { href: '/dashboard/habits/', label: 'Daily habits', icon: 'calendar' },
  { href: '/dashboard/reviews/', label: 'Reviews', icon: 'pen' }, { href: '/dashboard/finance/', label: 'Finance', icon: 'chart' }, { href: '/dashboard/career/', label: 'Career and learning', icon: 'brief' },
  { href: '/dashboard/seedpay/', label: 'SeedPay', icon: 'seed' }, { href: '/dashboard/journal/', label: 'Journal', icon: 'book' }, { href: '/dashboard/settings/', label: 'Settings', icon: 'gear' },
]

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`
}
export function SyncStatus({ sync, sample }: { sync: SyncInfo; sample: boolean }) {
  const { busy, run } = useAction()
  const [now, setNow] = useState('')
  useEffect(() => setNow(sync.goodAt ? `Synced ${ago(sync.goodAt)}` : 'Not synced yet'), [sync.goodAt])
  if (!sync.configured) return <p className="text-[0.95rem] text-muted">{sample ? 'Showing sample data' : 'Sheet not connected'}. <Link href="/dashboard/settings/#sheet" className="link">Connect your sheet</Link></p>
  const bad = sync.last?.ok === false
  return (
    <div className="text-[0.95rem]">
      <p className={bad ? 'text-bad' : 'text-muted'}>{busy ? 'Syncing…' : bad ? 'The last sync failed' : now}{sync.pending > 0 && !busy && `, ${sync.pending} waiting`}</p>
      <button type="button" disabled={busy} onClick={() => run(() => runSync({}))} className="link mt-1">Sync now</button>
    </div>
  )
}

function Frame({ settings, today, sync, email, checkIn, children }: Props) {
  const path = usePathname()
  const [more, setMore] = useState(false)
  const [logging, setLogging] = useState(false)
  useEffect(() => setMore(false), [path])
  const on = (href: string) => (href === '/dashboard/' ? path === href : path.startsWith(href)) ? ('page' as const) : undefined
  const item = 'flex min-h-11 items-center gap-3 rounded-lg px-3 text-muted transition-colors hover:bg-wash hover:text-ink aria-[current]:bg-wash aria-[current]:font-semibold aria-[current]:text-accent'
  const list = <ul className="grid gap-0.5">{nav.map((n) => <li key={n.href}><Link href={n.href} aria-current={on(n.href)} className={item}><Icon name={n.icon} /> {n.label}</Link></li>)}</ul>
  const foot = (
    <div className="grid gap-3 border-t border-line pt-4">
      <SyncStatus sync={sync} sample={settings.mode === 'sample'} />
      <div className="flex items-center justify-between"><button type="button" title={email} onClick={() => signOut({ callbackUrl: '/' })} className="link link-quiet py-2">Sign out</button><ThemeToggle /></div>
    </div>
  )
  return (
    <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#main" className="btn btn-primary fixed left-3 top-3 z-[60] -translate-y-24 focus:translate-y-0">Skip to content</a>
      <aside className="sticky top-0 hidden h-svh flex-col overflow-y-auto border-r border-line p-4 lg:flex">
        <Link href="/dashboard/" className="mb-6 flex items-center gap-3 px-2 py-2"><Symbol className="h-10 w-auto" /><span className="display text-xl">Endrit OS</span></Link>
        <nav aria-label="Dashboard" className="mb-6 grow">{list}</nav>
        {foot}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-line bg-bg px-4 sm:px-8">
          <Link href="/dashboard/" aria-label="Endrit OS, overview" className="lg:hidden"><Symbol className="h-10 w-auto" /></Link>
          <p className="text-muted max-sm:sr-only">{formatDay(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <button type="button" onClick={() => setLogging(true)} className="btn btn-primary btn-small min-h-11"><Icon name="check" /> Quick check-in</button>
        </header>
        {settings.mode === 'sample' && <section aria-label="Sample data"><p className="border-b border-line bg-wash px-4 py-3 sm:px-8">You’re looking at made-up sample data. <Link href="/dashboard/settings/#sheet" className="link">Connect your sheet or start fresh</Link></p></section>}
        <main id="main" tabIndex={-1} className="mx-auto max-w-[84rem] px-4 pb-32 pt-8 outline-none sm:px-8 lg:pb-20 lg:pt-10">{children}</main>
      </div>
      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {[nav[0], nav[1], nav[2], nav[4]].map((n) => <Link key={n.href} href={n.href} aria-current={on(n.href)} className="grid min-h-15 place-content-center justify-items-center text-[0.8rem] text-muted aria-[current]:font-semibold aria-[current]:text-accent"><Icon name={n.icon} />{n.label.split(' ').at(-1)![0].toUpperCase() + n.label.split(' ').at(-1)!.slice(1)}</Link>)}
        <button type="button" aria-expanded={more} onClick={() => setMore(true)} className="grid min-h-15 place-content-center justify-items-center text-[0.8rem] text-muted"><Icon name="menu" />More</button>
      </nav>
      <Dialog open={more} onClose={() => setMore(false)} title="Endrit OS">{list}<div className="mt-4">{foot}</div></Dialog>
      <Dialog open={logging} onClose={() => setLogging(false)} title="Quick check-in" wide><CheckInForm key={today} day={today} data={checkIn} gates={settings.gates} onSaved={() => setLogging(false)} /></Dialog>
    </div>
  )
}
export function Shell(p: Props & Record<string, unknown>) {
  return <ToastProvider><Frame {...p} /></ToastProvider>
}
