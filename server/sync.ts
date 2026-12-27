import 'server-only'
import { and, desc, eq, getTableColumns, inArray, isNotNull, sql, type SQL } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import { OS_YEAR, todayIn } from '@/lib/os/dates'
import { FINANCE_COLUMNS, parseDaily, parseFinance, parseGoals, parseWeekly, protectFormulas, TABS, type CellWrite, type FinanceField, type Grid } from '@/lib/os/sheet-map'
import type { Db } from './db'
import { clearAll } from './sample'
import { dayNotes, financeMonths, goalHistory, goals, habitEntries, habits, pillars, reviews, syncRuns } from './schema'
import { readSettings, writeSettings } from './settings'
import { readTabs, SheetError, writeCells } from './sheets'

const ALL_TABS = [1, 2, 3, 4].map(TABS.goals).concat(TABS.daily, TABS.weekly, TABS.finance)
/** Postgres changes a row's xmin on every write, so it shows whether a row was edited after it was read. */
const rev = (t: PgTable) => sql<string>`${t}.xmin::text`
const cell = (v: string | number | null | undefined) => v ?? ''

/** Writes edits made in the dashboard into the matching cells. Cells that hold formulas are never touched. */
async function push(db: Db, values: Record<string, Grid>, formulas: Record<string, Grid>) {
  const writes: CellWrite[] = []
  const placed = new Set<string>()
  const add = (tab: string, row: number, col: number, value: string | number | null | undefined) => {
    if (col >= 0 && cell(values[tab][row]?.[col] as string) !== cell(value)) writes.push({ tab, row, col, value: cell(value) })
  }

  const dirtyGoals = await db.select({ ...getTableColumns(goals), rev: rev(goals) }).from(goals).where(and(eq(goals.dirty, true), isNotNull(goals.externalId)))
  for (const q of [1, 2, 3, 4]) {
    const tab = TABS.goals(q)
    const { goals: sheet, col } = parseGoals(values[tab], formulas[tab])
    for (const g of dirtyGoals) {
      const at = sheet.find((s) => s.externalId === g.externalId)
      if (!at) continue
      placed.add(g.id)
      add(tab, at.row, col.title, g.title)
      add(tab, at.row, col.target, g.target)
      if (!at.derived) add(tab, at.row, col.actual, g.actual)
      add(tab, at.row, col.override, g.override ? g.override[0].toUpperCase() + g.override.slice(1) : '')
      add(tab, at.row, col.next, g.nextAction)
      add(tab, at.row, col.notes, g.notes)
    }
  }

  const daily = parseDaily(values[TABS.daily])
  const dirtyEntries = await db
    .select({ habitId: habitEntries.habitId, day: habitEntries.day, value: habitEntries.value, rev: rev(habitEntries), column: habits.sheetColumn })
    .from(habitEntries).innerJoin(habits, eq(habits.id, habitEntries.habitId)).where(eq(habitEntries.dirty, true))
  for (const e of dirtyEntries) {
    const row = daily.rows.find((r) => r.day === e.day)
    const h = daily.habits.find((x) => x.sheetColumn === e.column)
    if (!row || !h) continue
    placed.add(e.habitId + e.day)
    add(TABS.daily, row.row, h.col, e.value)
  }
  const dirtyNotes = await db.select({ ...getTableColumns(dayNotes), rev: rev(dayNotes) }).from(dayNotes).where(eq(dayNotes.dirty, true))
  for (const n of dirtyNotes) {
    const row = daily.rows.find((r) => r.day === n.day)
    if (!row) continue
    placed.add(n.day)
    for (const k of ['win', 'blocker', 'focus'] as const) add(TABS.daily, row.row, daily.text[k], n[k])
  }

  const weekly = parseWeekly(values[TABS.weekly], formulas[TABS.weekly])
  const dirtyReviews = await db.select({ ...getTableColumns(reviews), rev: rev(reviews) }).from(reviews).where(and(eq(reviews.dirty, true), eq(reviews.kind, 'week')))
  for (const w of dirtyReviews) {
    const row = weekly.rows.find((r) => r.periodEnd === w.periodEnd)
    if (!row) continue
    placed.add(w.id)
    for (const m of weekly.metrics) add(TABS.weekly, row.row, m.col, w.metrics[m.heading])
    add(TABS.weekly, row.row, weekly.col.wins, w.accomplished)
    add(TABS.weekly, row.row, weekly.col.blockers, w.heldBack)
    add(TABS.weekly, row.row, weekly.col.next, w.priorities.join('\n'))
  }

  const finance = parseFinance(values[TABS.finance])
  const dirtyMonths = await db.select({ ...getTableColumns(financeMonths), rev: rev(financeMonths) }).from(financeMonths).where(eq(financeMonths.dirty, true))
  for (const m of dirtyMonths) {
    const row = finance.rows.find((r) => r.monthEnd === m.monthEnd)
    if (!row) continue
    placed.add(m.monthEnd)
    for (const f of Object.keys(FINANCE_COLUMNS) as FinanceField[]) add(TABS.finance, row.row, finance.col[f], m[f])
    add(TABS.finance, row.row, finance.col.notes, m.notes)
  }

  const { safe, refused } = protectFormulas(writes, formulas)
  await writeCells(safe)
  // Only clear what was read above, so an edit made meanwhile stays queued.
  const same = (t: PgTable, seen: string) => sql`${rev(t)} = ${seen}`
  const clear = (t: typeof goals | typeof habitEntries | typeof dayNotes | typeof reviews | typeof financeMonths, where: SQL | undefined) => db.update(t).set({ dirty: false }).where(where)
  for (const g of dirtyGoals) await clear(goals, and(eq(goals.id, g.id), same(goals, g.rev)))
  for (const e of dirtyEntries) await clear(habitEntries, and(eq(habitEntries.habitId, e.habitId), eq(habitEntries.day, e.day), same(habitEntries, e.rev)))
  for (const n of dirtyNotes) await clear(dayNotes, and(eq(dayNotes.day, n.day), same(dayNotes, n.rev)))
  for (const w of dirtyReviews) await clear(reviews, and(eq(reviews.id, w.id), same(reviews, w.rev)))
  for (const m of dirtyMonths) await clear(financeMonths, and(eq(financeMonths.monthEnd, m.monthEnd), same(financeMonths, m.rev)))
  const total = dirtyGoals.length + dirtyEntries.length + dirtyNotes.length + dirtyReviews.length + dirtyMonths.length
  return { written: safe.length, refused: refused.length, unplaced: total - placed.size }
}

/** Copies the spreadsheet into the database. A blank cell means "not reported". */
async function pull(db: Db, values: Record<string, Grid>, formulas: Record<string, Grid>, today: string) {
  let count = 0
  await db.transaction(async (tx) => {
    const pillarIds = new Map((await tx.select().from(pillars)).map((p) => [p.name, p.id]))
    for (const q of [1, 2, 3, 4]) {
      const tab = TABS.goals(q)
      const sheet = parseGoals(values[tab], formulas[tab]).goals
      for (const [i, g] of sheet.entries()) {
        const name = g.pillar || 'Other'
        if (!pillarIds.has(name)) {
          const [p] = await tx.insert(pillars).values({ name, sort: pillarIds.size }).returning()
          pillarIds.set(name, p.id)
        }
        const synced = {
          pillarId: pillarIds.get(name)!, title: g.title, target: g.target, unit: g.unit, actual: g.actual, derived: g.derived,
          override: g.override, nextAction: g.nextAction, notes: g.notes,
        }
        const [row] = await tx.insert(goals).values({ externalId: g.externalId, year: OS_YEAR, quarter: q, sort: i, ...synced })
          .onConflictDoUpdate({ target: goals.externalId, set: synced, setWhere: eq(goals.dirty, false) }).returning({ id: goals.id })
        if (row && g.actual !== null)
          await tx.insert(goalHistory).values({ goalId: row.id, day: today, actual: g.actual }).onConflictDoUpdate({ target: [goalHistory.goalId, goalHistory.day], set: { actual: g.actual } })
        count++
      }
    }

    const daily = parseDaily(values[TABS.daily])
    const ids: string[] = []
    for (const [i, h] of daily.habits.entries()) {
      const shape = { kind: h.kind, unit: h.unit, max: h.max, gated: h.gated }
      const [row] = await tx.insert(habits).values({ name: h.name, sheetColumn: h.sheetColumn, target: h.max ?? 1, sort: i, ...shape })
        .onConflictDoUpdate({ target: habits.sheetColumn, set: shape }).returning({ id: habits.id })
      ids.push(row.id)
    }
    const known = await tx.select().from(habitEntries).where(inArray(habitEntries.habitId, ids))
    const at = new Map(known.map((e) => [`${e.habitId}|${e.day}`, e]))
    const upserts: { habitId: string; day: string; value: number }[] = []
    for (const r of daily.rows)
      for (const [i, habitId] of ids.entries()) {
        const old = at.get(`${habitId}|${r.day}`)
        if (old?.dirty) continue
        const value = r.values[i]
        if (value !== null) {
          if (old?.value !== value) upserts.push({ habitId, day: r.day, value })
          count++
        } else if (old) await tx.delete(habitEntries).where(and(eq(habitEntries.habitId, habitId), eq(habitEntries.day, r.day)))
      }
    for (let i = 0; i < upserts.length; i += 500)
      await tx.insert(habitEntries).values(upserts.slice(i, i + 500)).onConflictDoUpdate({ target: [habitEntries.habitId, habitEntries.day], set: { value: sql`excluded.value` } })
    for (const r of daily.rows) {
      if (!r.win && !r.blocker && !r.focus) continue
      const set = { win: r.win, blocker: r.blocker, focus: r.focus }
      await tx.insert(dayNotes).values({ day: r.day, ...set }).onConflictDoUpdate({ target: dayNotes.day, set, setWhere: eq(dayNotes.dirty, false) })
    }

    const weekly = parseWeekly(values[TABS.weekly], formulas[TABS.weekly])
    for (const r of weekly.rows) {
      if (!Object.keys(r.metrics).length && !r.wins && !r.blockers && !r.next) continue
      const set = { metrics: r.metrics, accomplished: r.wins, heldBack: r.blockers, priorities: r.next.split('\n').map((s) => s.trim()).filter(Boolean) }
      await tx.insert(reviews).values({ kind: 'week', periodEnd: r.periodEnd, ...set }).onConflictDoUpdate({ target: [reviews.kind, reviews.periodEnd], set, setWhere: eq(reviews.dirty, false) })
      count++
    }

    for (const { row: _row, monthEnd, ...m } of parseFinance(values[TABS.finance]).rows) {
      await tx.insert(financeMonths).values({ monthEnd, ...m }).onConflictDoUpdate({ target: financeMonths.monthEnd, set: m, setWhere: eq(financeMonths.dirty, false) })
      count++
    }
    await writeSettings(tx as unknown as Db, { mode: 'live', weeklyMetrics: weekly.metrics.map((m) => m.heading) })
  })
  return count
}

export interface SyncResult { ok: boolean; message: string }

/**
 * `push` only sends pending edits; `full` sends them and then reads everything back.
 * One sync runs at a time. A waiting sync holds no connection, so a burst of edits can't exhaust the pool.
 */
export async function sync(db: Db, mode: 'push' | 'full', wait = 2000): Promise<SyncResult> {
  for (let tries = 0; tries < 12; tries++) {
    const done = await db.transaction(async (tx) => {
      const [{ free }] = await tx.execute<{ free: boolean }>(sql`select pg_try_advisory_xact_lock(7002) as free`)
      return free ? run(db, mode) : null
    })
    if (done) return done
    await new Promise((r) => setTimeout(r, wait))
  }
  return { ok: false, message: 'Another sync is still running. Your edits are queued and go out with the next one.' }
}

async function run(db: Db, mode: 'push' | 'full'): Promise<SyncResult> {
  const [log] = await db.insert(syncRuns).values({}).returning()
  const finish = async (r: SyncResult, pulled = 0, pushed = 0) => {
    await db.update(syncRuns).set({ finishedAt: new Date(), ok: r.ok, message: r.message, pulled, pushed }).where(eq(syncRuns.id, log.id))
    return r
  }
  try {
    const { mode: current, timeZone } = await readSettings(db)
    if (mode === 'push' && current !== 'live') return finish({ ok: true, message: 'Nothing to send.' })
    const [formulas, before] = await Promise.all([readTabs(ALL_TABS, 'FORMULA'), readTabs(ALL_TABS, 'UNFORMATTED_VALUE')])
    // Parse everything before changing anything: a renamed heading must not cost any data.
    for (const q of [1, 2, 3, 4]) parseGoals(before[TABS.goals(q)], formulas[TABS.goals(q)])
    parseDaily(before[TABS.daily]); parseWeekly(before[TABS.weekly], formulas[TABS.weekly]); parseFinance(before[TABS.finance])
    if (current === 'sample') await clearAll(db)

    const sent = await push(db, before, formulas)
    const pulled = mode === 'full' ? await pull(db, sent.written ? await readTabs(ALL_TABS, 'UNFORMATTED_VALUE') : before, formulas, todayIn(timeZone)) : 0
    const kept = sent.refused ? ` ${sent.refused} ${sent.refused === 1 ? 'cell holds a formula and was' : 'cells hold formulas and were'} left alone.` : ''
    const lost = sent.unplaced ? ` ${sent.unplaced} ${sent.unplaced === 1 ? 'edit has' : 'edits have'} no matching row in the sheet and ${sent.unplaced === 1 ? 'stays' : 'stay'} here only.` : ''
    return finish({ ok: true, message: `Synced. ${sent.written} ${sent.written === 1 ? 'edit' : 'edits'} sent to the sheet.${kept}${lost}` }, pulled, sent.written)
  } catch (e) {
    const known = e instanceof SheetError || (e instanceof Error && /heading|missing one of/.test(e.message))
    if (!known) console.error('sync failed', e instanceof Error ? e.name : 'unknown')
    return finish({ ok: false, message: known ? (e as Error).message : 'The sync stopped unexpectedly. Nothing was lost: edits stay queued and are sent next time.' })
  }
}

export async function lastSync(db: Db) {
  const [last] = await db.select().from(syncRuns).orderBy(desc(syncRuns.startedAt)).limit(1)
  const [good] = await db.select().from(syncRuns).where(eq(syncRuns.ok, true)).orderBy(desc(syncRuns.startedAt)).limit(1)
  const [{ pending }] = await db.execute<{ pending: number }>(sql`select (
    (select count(*) from goals where dirty) + (select count(*) from habit_entries where dirty) + (select count(*) from day_notes where dirty)
    + (select count(*) from reviews where dirty) + (select count(*) from finance_months where dirty))::int as pending`)
  return { last: last ?? null, good: good ?? null, pending: Number(pending) }
}
