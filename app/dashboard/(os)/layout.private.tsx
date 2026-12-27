import type { Metadata } from 'next'
import { Shell } from '@/components/os/shell'
import { hasDatabase } from '@/server/db'
import { requireOwner } from '@/server/auth'
import { getDayNote, getHabits, getShell } from '@/server/queries'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: { default: 'Endrit OS', template: '%s | Endrit OS' }, robots: { index: false, follow: false, nocache: true } }

export default async function OsLayout({ children }: { children: React.ReactNode }) {
  const owner = await requireOwner()
  if (!hasDatabase()) return <main className="wrap py-24"><h1 className="h2">Connect a database</h1><p className="mt-4 text-muted">Add DATABASE_URL to your host’s environment variables, then redeploy. The README has the steps.</p></main>
  const shell = await getShell()
  const [{ habits, byHabit }, note] = await Promise.all([getHabits(shell.today, shell.today), getDayNote(shell.today)])
  return <Shell {...shell} email={owner.email} checkIn={{ habits, values: Object.fromEntries(Object.entries(byHabit).map(([id, e]) => [id, e[shell.today]])), note }}>{children}</Shell>
}
