import 'server-only'
import { addDays, monthEnd, OS_YEAR, todayIn, weekEnding } from '@/lib/os/dates'
import type { Db } from './db'
import { dayNotes, financeMonths, goalHistory, goals, habitEntries, habits, journal, pillars, records, reviews, steps } from './schema'
import { readSettings, writeSettings } from './settings'

/** Removes dashboard data. Keeps settings, the sync log and contact messages. */
export async function clearAll(db: Db) {
  for (const t of [habitEntries, habits, dayNotes, reviews, financeMonths, records, journal, steps, goals, pillars]) await db.delete(t)
}

/** Repeatable noise, so the sample looks the same on every load. */
function noise(seed: number) {
  let s = seed
  return () => ((s = (s * 1103515245 + 12345) % 2147483648), s / 2147483648)
}

/** Invented data for trying the dashboard before the spreadsheet is connected. None of it describes anyone. */
export async function loadSample(db: Db) {
  await clearAll(db)
  const { timeZone } = await readSettings(db)
  const today = todayIn(timeZone)
  const r = noise(7)
  const names = ['Faith', 'Health', 'Career', 'Finance', 'Family and friends', 'Travel and networking', 'Personal growth', 'Home', 'Venture', 'Legal and admin']
  const p = await db.insert(pillars).values(names.map((name, sort) => ({ name, sort }))).returning()
  const rows: [number, string, number, string, number | null, boolean, 'blocked' | 'deferred' | null, string][] = [
    [0, 'Sample: keep a daily practice', 60, 'days', 22, false, null, 'Same time every morning'],
    [1, 'Sample: strength training', 36, 'sessions', 15, true, null, 'Three sessions a week'],
    [2, 'Sample: practice product cases', 24, 'cases', 9, true, null, 'Two cases on weekday evenings'],
    [3, 'Sample: build an emergency fund', 6000, '$', 2600, true, null, 'Move savings on payday'],
    [4, 'Sample: weekly family call', 13, 'calls', 13, false, null, ''],
    [5, 'Sample: one weekend trip', 1, 'milestone', 0, false, 'deferred', 'Choose dates in spring'],
    [6, 'Sample: finish three books', 3, 'books', 1, false, null, 'Ten pages before bed'],
    [7, 'Sample: repaint the hallway', 1, 'milestone', null, false, null, 'Get two quotes'],
    [8, 'Sample: write the product brief', 1, 'milestone', 0.5, false, null, 'Draft the second half'],
    [9, 'Sample: renew a document', 1, 'milestone', 0, false, 'blocked', 'Waiting for a reply'],
  ]
  const g = await db.insert(goals).values(rows.map(([pi, title, target, unit, actual, major, override, nextAction], sort) => ({
    year: OS_YEAR, quarter: 1, pillarId: p[pi].id, title, target, unit, actual, major, override, nextAction, sort, deadline: `${OS_YEAR}-03-${String(12 + sort).padStart(2, '0')}`,
  }))).returning()
  await db.insert(goalHistory).values(g.filter((x) => x.actual).flatMap((x) => [0.15, 0.3, 0.45, 0.65, 0.8, 1].map((f, i) => ({ goalId: x.id, day: addDays(today, (i - 5) * 7), actual: Math.round(x.actual! * f * 10) / 10 }))))
  await db.insert(steps).values([
    { goalId: g[1].id, kind: 'milestone' as const, title: 'Sample: 12 sessions by the end of January', due: `${OS_YEAR}-01-31` },
    { goalId: g[1].id, kind: 'milestone' as const, title: 'Sample: 24 sessions by the end of February', due: `${OS_YEAR}-02-28` },
    { goalId: g[2].id, kind: 'milestone' as const, title: 'Sample: first mock interview', due: `${OS_YEAR}-01-20` },
    { goalId: g[2].id, kind: 'task' as const, title: 'Sample: write up one case', due: today },
    { goalId: g[3].id, kind: 'task' as const, title: 'Sample: check last month’s spending', due: today },
    { goalId: null, kind: 'task' as const, title: 'Sample: plan tomorrow', due: today, doneAt: new Date() },
  ])
  const h = await db.insert(habits).values([
    { name: 'Morning practice', kind: 'check' as const }, { name: 'Exercise', kind: 'check' as const }, { name: 'Healthy meals', kind: 'check' as const },
    { name: 'Sleep', kind: 'number' as const, unit: 'hours', max: 24, target: 7 }, { name: 'Career preparation', kind: 'number' as const, unit: 'minutes', target: 30 },
    { name: 'Learning', kind: 'number' as const, unit: 'minutes', target: 20 }, { name: 'Family contact', kind: 'check' as const },
  ].map((x, sort) => ({ target: 1, ...x, sort }))).returning()
  const entries = []
  for (let i = 90; i >= 1; i--)
    for (const x of h) {
      if (r() < 0.18) continue // left unreported
      const good = r() < 0.62 + (90 - i) / 400
      entries.push({ habitId: x.id, day: addDays(today, -i), value: x.kind === 'check' ? Number(good) : x.unit === 'hours' ? Math.round((good ? 7 + r() * 1.4 : 5.2 + r()) * 10) / 10 : good ? x.target + Math.round(r() * 5) * 5 : Math.round(r() * 3) * 5 })
    }
  for (let i = 0; i < entries.length; i += 300) await db.insert(habitEntries).values(entries.slice(i, i + 300))
  await db.insert(dayNotes).values({ day: addDays(today, -1), win: 'Sample: finished a hard task early', blocker: '', focus: 'Sample: start with the case write-up' })
  await db.insert(reviews).values([2, 1].map((n) => ({
    kind: 'week' as const, periodEnd: addDays(weekEnding(today), -7 * n), accomplished: 'Sample: kept the training plan and finished two cases.', heldBack: 'Sample: two late nights.',
    aheadBehind: 'Sample: ahead on calls, behind on reading.', priorities: ['Sample: three sessions', 'Sample: one mock interview', 'Sample: no screens after ten'], change: 'Sample: read before opening email.',
    summary: n === 2 ? 'Sample summary: you met 30 of 41 reported habit entries (73%).' : 'Sample summary: you met 33 of 42 reported habit entries (79%). That is 6 points higher than the week before.',
  })))
  const months = Array.from({ length: 18 }, (_, i) => monthEnd(OS_YEAR - 1, 7 + i))
  await db.insert(financeMonths).values(months.map((m, i) => {
    const actual = m < today
    const k = (v: number) => (actual ? Math.round(v) : null)
    return {
      monthEnd: m, isStart: i === 0, cash: k(6000 + i * 420 + r() * 500), investments: k(4000 + i * 380 + r() * 300), retirement: k(5000 + i * 450), otherAssets: k(0), debts: k(3800 - i * 260),
      baseline: 11200 + i * 1350, stretch: 11200 + i * 1800, income: k(4200), spending: k(2900 + r() * 500), contributions: k(700), savingsTarget: 1000,
    }
  }))
  await db.insert(records).values([
    { kind: 'application' as const, title: 'Sample: Product Manager', subtitle: 'Example Co', stage: 'Applied', priority: 1, due: addDays(today, 5) },
    { kind: 'application' as const, title: 'Sample: Operations Lead', subtitle: 'Placeholder Inc', stage: 'Saved', due: addDays(today, 12) },
    { kind: 'course' as const, title: 'Sample: Product analytics', subtitle: 'Online course', stage: 'In progress', amount: 4, target: 10, due: `${OS_YEAR}-02-15` },
    { kind: 'prep' as const, title: 'Sample: estimation questions', subtitle: 'Case', stage: 'Practising', amount: 3, target: 8 },
    { kind: 'feature' as const, title: 'Sample: application form', subtitle: 'Module one', stage: 'Now', priority: 1 },
    { kind: 'feature' as const, title: 'Sample: review queue', subtitle: 'Module one', stage: 'Next' },
    { kind: 'feature' as const, title: 'Sample: export to CSV', subtitle: 'Reports', stage: 'Later', priority: 3 },
  ])
  await db.insert(journal).values({ day: addDays(today, -1), title: 'Sample entry', body: 'This is where private notes go. Sample entries disappear when you connect your spreadsheet or start fresh.' })
  await writeSettings(db, { mode: 'sample' })
}

/** An empty system with starter pillars and habits, for working without the spreadsheet. */
export async function startFresh(db: Db) {
  const keepPillars = (await db.select().from(pillars)).map((p) => ({ name: p.name, sort: p.sort }))
  const keepHabits = (await db.select().from(habits)).map(({ id: _id, ...h }) => h)
  await clearAll(db)
  if (keepPillars.length) await db.insert(pillars).values(keepPillars)
  if (keepHabits.length) await db.insert(habits).values(keepHabits)
  await writeSettings(db, { mode: 'live' })
}
