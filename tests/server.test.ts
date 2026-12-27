import { generateKeyPairSync } from 'node:crypto'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { eq, sql } from 'drizzle-orm'
import postgres from 'postgres'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Grid } from '@/lib/os/sheet-map'

// Runs against a throwaway Postgres: TEST_DATABASE_URL=postgres://... npm test
const url = process.env.TEST_DATABASE_URL
let email: string | null = 'owner@example.com'
vi.mock('next-auth', () => ({ getServerSession: async () => (email ? { user: { email } } : null) }))
vi.mock('next/cache', () => ({ revalidatePath: () => {}, revalidateTag: () => {} }))
vi.mock('next/server', () => ({ after: () => {} }))

type Book = Record<string, Grid>
let book: Book
let writes: { range: string; values: Grid }[] = []
let onRead: (() => Promise<void>) | null = null
const goalsHead = ['Goal ID', 'Pillar', 'Goal / outcome', 'Target', 'Unit', 'Actual', 'Progress', 'Status', 'Override', 'Next action / meaning', 'Evidence / notes']
const newBook = (): Book => ({
  'Q1 Goals': [['Title'], goalsHead, ['Q1-01', 'Alpha', 'Read', 10, 'books', '', '', '', '', '', ''], ['Q1-02', 'Beta', 'Walk', 30, 'days', '=COUNT(X)', '', '', '', '', '']],
  'Q2 Goals': [goalsHead], 'Q3 Goals': [goalsHead], 'Q4 Goals': [goalsHead],
  'Daily Check-in': [['Date', 'Quarter', 'Week ending', 'Walk (0/1)', 'Read minutes', 'Win', 'Blocker', "Tomorrow's focus"], [46388, 'Q1', 46390, 1, '', '', '', ''], [46389, 'Q1', 46390, '', '', '', '', '']],
  'Weekly Review': [['Week ending', 'Quarter', 'Calls', 'Wins', 'Blockers', 'Next 3 actions'], [46390, 'Q1', '', '', '', '']],
  Finance: [['Month end', 'Quarter', 'Cash', 'Brokerage / IRA', '401(k) / retirement', 'Other assets', 'Total debts', 'Net worth (auto)', 'Baseline path', 'Stretch path', 'Net income', 'Total spending', 'Notes'], [46418, 'Q1', '', '', '', '', '', '=SUM(C2:F2)-G2', 1000, 2000, '', '', '']],
})
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status })
let status = 200
const fakeGoogle = async (input: string | URL | Request, init?: RequestInit) => {
  const u = new URL(String(input))
  if (u.host === 'oauth2.googleapis.com') return json({ access_token: 't', expires_in: 3600 })
  if (status !== 200) return json({}, status)
  if (u.pathname.endsWith('values:batchGet')) {
    const formulas = u.searchParams.get('valueRenderOption') === 'FORMULA'
    const out = u.searchParams.getAll('ranges').map((r) => ({ values: book[r.slice(1, -1)].map((row) => row.map((c) => (!formulas && String(c).startsWith('=') ? 7 : c))) }))
    const hook = onRead; onRead = null; await hook?.()
    return json({ valueRanges: out })
  }
  const body = JSON.parse(String(init!.body)) as { valueInputOption: string; data: typeof writes }
  expect(body.valueInputOption).toBe('RAW')
  writes.push(...body.data)
  for (const w of body.data) { const [, tab, col, row] = /^'(.+)'!([A-Z]+)(\d+)$/.exec(w.range)!; book[tab][Number(row) - 1][col.charCodeAt(0) - 65] = w.values[0][0] }
  return json({})
}

describe.skipIf(!url)('with a database', async () => {
  const client = postgres(url ?? 'postgres://localhost/none', { max: 1, onnotice: () => {} })
  const db = drizzle(client)
  const s = await import('@/server/schema')
  const q = await import('@/server/queries')
  const a = await import('@/server/actions')
  const { sync } = await import('@/server/sync')
  const { rawDb } = await import('@/server/db')
  const { readSettings } = await import('@/server/settings')
  const note = { win: '', blocker: '', focus: '' }

  beforeAll(async () => {
    if (!/test/.test(new URL(url!).pathname)) throw new Error('TEST_DATABASE_URL must name a database with "test" in it; these tests erase it.')
    Object.assign(process.env, {
      DATABASE_URL: url, OWNER_EMAILS: 'owner@example.com', NEXTAUTH_SECRET: 'test', GOOGLE_SHEET_ID: 'sheet', GOOGLE_SERVICE_ACCOUNT_EMAIL: 'robot@example.com',
      GOOGLE_SERVICE_ACCOUNT_KEY: generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } }).privateKey,
    })
    vi.stubGlobal('fetch', fakeGoogle)
    await client`drop schema public cascade`; await client`create schema public`; await client`drop schema if exists drizzle cascade`
    await migrate(db, { migrationsFolder: 'drizzle' })
  })
  beforeEach(async () => {
    email = 'owner@example.com'; status = 200; writes = []; onRead = null; book = structuredClone(newBook())
    await client`truncate pillars, goals, habits, habit_entries, day_notes, reviews, finance_months, records, journal, settings, sync_runs, steps cascade`
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-02T18:00:00Z') })
  })
  afterAll(async () => { vi.useRealTimers(); await client.end() })

  it.each([null, 'stranger@example.com'])('refuses %s on every query and action', async (who) => {
    email = who
    for (const [name, fn] of Object.entries(q)) await expect((fn as (...x: unknown[]) => Promise<unknown>)([], [], []), name).rejects.toThrow('Not authorized')
    for (const [name, fn] of Object.entries(a)) expect(await (fn as (x: unknown) => Promise<unknown>)({}), name).toMatchObject({ ok: false, error: expect.stringContaining('Sign in again') })
    expect(await db.select().from(s.pillars)).toEqual([])
  })
  it('loads the sample once when requests arrive together', async () => {
    await Promise.all([1, 2, 3, 4].map(() => q.getShell()))
    expect((await q.getPillars()).length).toBe(10)
  })
  it('imports the sheet and replaces the sample', async () => {
    await q.getShell()
    expect(await sync(rawDb(), 'full')).toMatchObject({ ok: true })
    expect((await q.getPillars()).map((p) => p.name)).toEqual(['Alpha', 'Beta'])
    const goals = await q.getGoals(2027, 1)
    expect(goals.map((g) => [g.title, g.actual, g.derived])).toEqual([['Read', null, false], ['Walk', 7, true]])
    const { habits, byHabit } = await q.getHabits('2027-01-01', '2027-01-31')
    expect(byHabit[habits[0].id]).toEqual({ '2027-01-01': 1 })
    expect(byHabit[habits[1].id] ?? {}).toEqual({})
    expect((await readSettings(rawDb())).mode).toBe('live')
  })
  it('sends edits to the right cells and never to a formula', async () => {
    await sync(rawDb(), 'full')
    const { habits } = await q.getHabits('2027-01-01', '2027-01-31')
    expect(await a.saveCheckIn({ day: '2027-01-02', values: { [habits[0].id]: 0, [habits[1].id]: 25 }, note: { ...note, win: '=1+1' } })).toMatchObject({ ok: true })
    const [, walk] = await q.getGoals(2027, 1)
    expect(await a.saveGoal({ id: walk.id, year: 2027, quarter: 1, pillarId: walk.pillarId, title: 'Walk', target: 30, unit: 'days', actual: 99, major: true, deadline: null, override: null, nextAction: 'Go', notes: '', obstacles: '' })).toMatchObject({ ok: true })
    expect(await sync(rawDb(), 'push')).toMatchObject({ ok: true })
    expect(Object.fromEntries(writes.map((w) => [w.range, w.values[0][0]]))).toEqual({ "'Daily Check-in'!D3": 0, "'Daily Check-in'!E3": 25, "'Daily Check-in'!F3": '=1+1', "'Q1 Goals'!J4": 'Go' })
    expect(book['Q1 Goals'][3][5]).toBe('=COUNT(X)')
    expect((await q.getShell()).sync.pending).toBe(0)
  })
  it('clears a cell when an entry is taken back', async () => {
    await sync(rawDb(), 'full')
    const { habits } = await q.getHabits('2027-01-01', '2027-01-31')
    await a.saveCheckIn({ day: '2027-01-01', values: { [habits[0].id]: null }, note })
    await sync(rawDb(), 'full')
    expect(book['Daily Check-in'][1][3]).toBe('')
    expect((await q.getHabits('2027-01-01', '2027-01-31')).byHabit[habits[0].id] ?? {}).toEqual({})
  })
  it('keeps an edit made while a sync is running', async () => {
    await sync(rawDb(), 'full')
    const [read] = await q.getGoals(2027, 1)
    const edit = (nextAction: string) => a.saveGoal({ id: read.id, year: 2027, quarter: 1, pillarId: read.pillarId, title: 'Read', target: 10, unit: 'books', actual: 1, major: false, deadline: null, override: null, nextAction, notes: '', obstacles: '' })
    await edit('first')
    const real = globalThis.fetch
    vi.stubGlobal('fetch', async (u: string, i?: RequestInit) => { if (String(u).includes('batchUpdate')) { vi.stubGlobal('fetch', real); await edit('second') } return real(u, i) })
    await sync(rawDb(), 'full')
    expect((await q.getGoals(2027, 1))[0].nextAction).toBe('second')
    expect((await q.getShell()).sync.pending).toBe(1)
    await sync(rawDb(), 'full')
    expect(book['Q1 Goals'][2][9]).toBe('second')
  })
  it('keeps everything and explains itself when Google says no', async () => {
    await sync(rawDb(), 'full')
    const { habits } = await q.getHabits('2027-01-01', '2027-01-31')
    await a.saveCheckIn({ day: '2027-01-02', values: { [habits[0].id]: 1 }, note })
    status = 403
    const r = await sync(rawDb(), 'full')
    expect(r.ok).toBe(false); expect(r.message).toContain('Share')
    expect((await q.getShell()).sync.pending).toBe(2)
    status = 200
    expect((await sync(rawDb(), 'push')).ok).toBe(true)
    expect(book['Daily Check-in'][2][3]).toBe(1)
  })
  it('changes nothing when a heading was renamed', async () => {
    await sync(rawDb(), 'full')
    book['Q1 Goals'][1][2] = 'Something else'
    const r = await sync(rawDb(), 'full')
    expect(r.ok).toBe(false); expect(r.message).toMatch(/missing one of/)
    expect((await q.getGoals(2027, 1)).length).toBe(2)
  })
  it('runs one sync at a time', async () => {
    const [x, y] = await Promise.all([sync(rawDb(), 'full', 100), sync(rawDb(), 'full', 100)])
    expect([x, y], JSON.stringify([x, y])).toMatchObject([{ ok: true }, { ok: true }])
    expect((await q.getPillars()).length).toBe(2)
  })
  it('validates input on the server', async () => {
    await q.getShell()
    const [p] = await q.getPillars()
    expect(await a.saveGoal({ year: 2027, quarter: 1, pillarId: p.id, title: ' ', target: 1, unit: '', actual: null, major: false, deadline: null, override: null, nextAction: '', notes: '', obstacles: '' })).toMatchObject({ ok: false })
    expect(await a.saveDoc({ goalId: p.id, label: 'x', url: 'javascript:alert(1)' })).toMatchObject({ ok: false })
    expect(await a.saveCheckIn({ day: '2027-01-09', values: {}, note })).toMatchObject({ ok: false, error: expect.stringContaining('future') })
  })
  it('holds business and employment records behind authorization', async () => {
    await q.getShell()
    const base = { subtitle: '', priority: 2, amount: null, target: null, due: null, url: '', notes: '' }
    expect(await a.saveItem({ ...base, kind: 'school', title: 'A school', stage: 'To research' })).toMatchObject({ ok: false })
    expect(await a.saveItem({ ...base, kind: 'application', title: 'A role', stage: 'Accepted' })).toMatchObject({ ok: false })
  })
  it('allows three major outcomes a quarter', async () => {
    await q.getShell()
    const goals = await q.getGoals(2027, 1)
    const g = goals.find((x) => !x.major)!
    const n = goals.filter((x) => x.major).length
    expect(n).toBe(3)
    expect(await a.saveGoal({ id: g.id, year: 2027, quarter: 1, pillarId: g.pillarId, title: g.title, target: g.target, unit: g.unit, actual: g.actual, major: true, deadline: null, override: null, nextAction: '', notes: '', obstacles: '' })).toMatchObject({ ok: false, error: expect.stringContaining('three') })
    await db.delete(s.goals).where(eq(s.goals.id, g.id)); await db.execute(sql`select 1`)
  })
})
