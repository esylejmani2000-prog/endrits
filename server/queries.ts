import 'server-only'
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm'
import { progressOf, statusOf, type Entries } from '@/lib/os/calc'
import { activeQuarter, addDays, todayIn } from '@/lib/os/dates'
import type { RecordKind } from '@/lib/os/types'
import { ownerDb } from './auth'
import type { Db } from './db'
import { contactMessages, dayNotes, financeMonths, goalDocs, goalHistory, goals, habitEntries, habits, journal, pillars, records, reviews, steps } from './schema'
import { loadSample } from './sample'
import { readSettings } from './settings'
import { sheetsConfigured } from './sheets'
import { lastSync } from './sync'

// Every function here starts with ownerDb(), which refuses anyone but the owner.

const isEmpty = async (db: Db) => !(await db.select({ id: pillars.id }).from(pillars).limit(1)).length
/** Several requests arrive together on a first visit; the lock lets only one of them load the sample. */
const firstLoad = (db: Db) => db.transaction(async (tx) => {
  await tx.execute(sql`select pg_advisory_xact_lock(7001)`)
  if (await isEmpty(tx as unknown as Db)) await loadSample(tx as unknown as Db)
})

export async function getShell() {
  const db = await ownerDb()
  const settings = await readSettings(db)
  if (settings.mode === 'sample' && (await isEmpty(db))) await firstLoad(db)
  const today = todayIn(settings.timeZone)
  const sync = await lastSync(db)
  return {
    settings, today, quarter: activeQuarter(today),
    sync: {
      configured: sheetsConfigured(), pending: sync.pending,
      last: sync.last && { ok: sync.last.ok, message: sync.last.message, at: sync.last.startedAt.toISOString() },
      goodAt: sync.good?.startedAt.toISOString() ?? null,
    },
  }
}

export async function getGoals(year: number, quarter: number, archived = false) {
  const db = await ownerDb()
  const rows = await db.select({ goal: goals, pillar: pillars.name, pillarSort: pillars.sort }).from(goals).innerJoin(pillars, eq(pillars.id, goals.pillarId))
    .where(and(eq(goals.year, year), eq(goals.quarter, quarter), archived ? isNotNull(goals.archivedAt) : isNull(goals.archivedAt)))
    .orderBy(desc(goals.major), asc(goals.sort), asc(goals.title))
  return rows.map(({ goal: { archivedAt, dirty, ...g }, pillar, pillarSort }) => ({ ...g, archived: Boolean(archivedAt), dirty, pillar, pillarSort, progress: progressOf(g), status: statusOf(g) }))
}
export type Goal = Awaited<ReturnType<typeof getGoals>>[number]

export async function getGoalDetails(ids: string[]) {
  const db = await ownerDb()
  if (!ids.length) return { steps: [], docs: [], history: [] }
  const [s, docs, history] = await Promise.all([
    db.select().from(steps).where(inArray(steps.goalId, ids)).orderBy(asc(steps.due), asc(steps.createdAt)),
    db.select().from(goalDocs).where(inArray(goalDocs.goalId, ids)),
    db.select().from(goalHistory).where(inArray(goalHistory.goalId, ids)).orderBy(asc(goalHistory.day)),
  ])
  return { steps: s.map(toStep), docs, history }
}
const toStep = (s: typeof steps.$inferSelect) => ({ id: s.id, goalId: s.goalId, kind: s.kind, title: s.title, due: s.due, done: Boolean(s.doneAt), doneAt: s.doneAt?.toISOString() ?? null })
export type Step = ReturnType<typeof toStep>

export async function getPillars() {
  const db = await ownerDb()
  return db.select().from(pillars).orderBy(asc(pillars.sort))
}

export async function getHabits(from: string, to: string) {
  const db = await ownerDb()
  const list = await db.select().from(habits).where(isNull(habits.archivedAt)).orderBy(asc(habits.sort))
  const rows = await db.select().from(habitEntries).where(and(gte(habitEntries.day, from), lte(habitEntries.day, to), isNotNull(habitEntries.value)))
  const byHabit: Record<string, Entries> = {}
  for (const r of rows) (byHabit[r.habitId] ??= {})[r.day] = r.value!
  return { habits: list.map(({ archivedAt: _a, ...h }) => h), byHabit }
}
export type Habit = Awaited<ReturnType<typeof getHabits>>['habits'][number]

export async function getDayNote(day: string) {
  const db = await ownerDb()
  const [n] = await db.select().from(dayNotes).where(eq(dayNotes.day, day))
  return { win: n?.win ?? '', blocker: n?.blocker ?? '', focus: n?.focus ?? '' }
}

/** Open tasks due today or earlier, plus anything finished today. */
export async function getToday(today: string, timeZone: string) {
  const db = await ownerDb()
  const open = await db.select().from(steps).where(and(eq(steps.kind, 'task'), or(isNotNull(steps.doneAt), isNull(steps.due), lte(steps.due, today)))).orderBy(asc(steps.due), asc(steps.createdAt))
  return open.filter((s) => !s.doneAt || todayIn(timeZone, s.doneAt) === today).map(toStep)
}
export async function getUpcoming(today: string) {
  const db = await ownerDb()
  const rows = await db.select({ step: steps, goal: goals.title }).from(steps).leftJoin(goals, eq(goals.id, steps.goalId))
    .where(and(eq(steps.kind, 'milestone'), isNull(steps.doneAt), gte(steps.due, addDays(today, -14)), or(isNull(steps.goalId), isNull(goals.archivedAt)))).orderBy(asc(steps.due)).limit(6)
  return rows.map((r) => ({ ...toStep(r.step), goal: r.goal }))
}
export async function countTasksDone(from: string, to: string, timeZone: string) {
  const db = await ownerDb()
  const rows = await db.select({ at: steps.doneAt }).from(steps).where(isNotNull(steps.doneAt))
  return rows.filter((r) => { const d = todayIn(timeZone, r.at!); return d >= from && d <= to }).length
}

export async function getReviews(kind: 'week' | 'quarter') {
  const db = await ownerDb()
  const rows = await db.select().from(reviews).where(eq(reviews.kind, kind)).orderBy(desc(reviews.periodEnd))
  return rows.map(({ dirty: _d, savedAt, ...r }) => ({ ...r, savedAt: savedAt.toISOString() }))
}
export type Review = Awaited<ReturnType<typeof getReviews>>[number]

export async function getFinance() {
  const db = await ownerDb()
  return (await db.select().from(financeMonths).orderBy(asc(financeMonths.monthEnd))).map(({ dirty: _d, ...m }) => m)
}
export type Month = Awaited<ReturnType<typeof getFinance>>[number]

export async function getRecords(kinds: RecordKind[]) {
  const db = await ownerDb()
  return (await db.select().from(records).where(inArray(records.kind, kinds)).orderBy(asc(records.priority), asc(records.due), asc(records.createdAt))).map(({ createdAt: _c, ...r }) => r)
}
export type Item = Awaited<ReturnType<typeof getRecords>>[number]

export async function getJournal() {
  const db = await ownerDb()
  return (await db.select().from(journal).orderBy(desc(journal.day), desc(journal.updatedAt)).limit(200)).map(({ updatedAt, ...j }) => ({ ...j, updatedAt: updatedAt.toISOString() }))
}
export type Entry = Awaited<ReturnType<typeof getJournal>>[number]

export async function getMessages() {
  const db = await ownerDb()
  return (await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(50)).map(({ sender: _s, createdAt, readAt, ...m }) => ({ ...m, read: Boolean(readAt), at: createdAt.toISOString() }))
}
