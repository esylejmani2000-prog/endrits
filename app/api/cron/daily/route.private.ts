import { timingSafeEqual } from 'node:crypto'
import { and, eq, isNotNull } from 'drizzle-orm'
import { addDays, todayIn } from '@/lib/os/dates'
import { hasDatabase, rawDb } from '@/server/db'
import { emailOwner } from '@/server/email'
import { habitEntries, reviews } from '@/server/schema'
import { readSettings } from '@/server/settings'
import { sheetsConfigured } from '@/server/sheets'
import { sync } from '@/server/sync'

export const maxDuration = 60

function allowed(req: Request) {
  const secret = process.env.CRON_SECRET
  const given = Buffer.from(req.headers.get('authorization') ?? '')
  const wanted = Buffer.from(`Bearer ${secret}`)
  return Boolean(secret) && given.length === wanted.length && timingSafeEqual(given, wanted)
}

export async function GET(req: Request) {
  if (!allowed(req)) return Response.json({ error: 'Not authorized' }, { status: 401 })
  if (!hasDatabase()) return Response.json({ error: 'No database' }, { status: 503 })
  const db = rawDb()
  const s = await readSettings(db)
  const synced = sheetsConfigured() && s.mode === 'live' ? (await sync(db, 'full')).ok : null

  // Reminders say only that something is waiting. No goals, habits or amounts leave the dashboard.
  let reminded = false
  const today = todayIn(s.timeZone)
  const link = `${process.env.NEXTAUTH_URL ?? ''}/dashboard/`
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()
  if (s.reminders.cadence === 'daily') {
    const logged = await db.select({ d: habitEntries.day }).from(habitEntries).where(and(eq(habitEntries.day, today), isNotNull(habitEntries.value))).limit(1)
    if (!logged.length) reminded = await emailOwner('Two minutes for today’s check-in', `Nothing is logged for today yet.\n\n${link}`)
  } else if (s.reminders.cadence === 'weekly' && weekday === s.reminders.weekday) {
    const done = await db.select({ d: reviews.id }).from(reviews).where(and(eq(reviews.kind, 'week'), eq(reviews.periodEnd, addDays(today, (7 - weekday) % 7)))).limit(1)
    if (!done.length) reminded = await emailOwner('Your weekly review is ready to write', `This week’s review is still open.\n\n${link}reviews/`)
  }
  return Response.json({ ok: true, synced, reminded })
}
