'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath, revalidateTag } from 'next/cache'
import { after } from 'next/server'
import { z } from 'zod'
import { SITE_FIELDS } from '@/content/site'
import { weekSummary } from '@/lib/os/calc'
import { addDays, daysBetween, isDay, quarterBounds, quarterOf, todayIn } from '@/lib/os/dates'
import { GATE_STATES, gateOpen, gateReason, KINDS, type RecordKind } from '@/lib/os/types'
import { getOwner, NotAuthorized, ownerDb } from './auth'
import type { Db } from './db'
import { countTasksDone, getGoals, getHabits } from './queries'
import { loadSample, startFresh } from './sample'
import { contactMessages, dayNotes, financeMonths, goalDocs, goalHistory, goals, habitEntries, habits, journal, pillars, records, reviews, settings, steps } from './schema'
import { readSettings, writeSettings } from './settings'
import { sheetsConfigured } from './sheets'
import { sync } from './sync'

export type Result = { ok: true; message?: string } | { ok: false; error: string }
/** Thrown for a problem the owner can fix; its message is shown as is. */
class Problem extends Error {}

/** Every action is built with this: owner check first, then validation, then the work. */
function ownerAction<S extends z.ZodType>(schema: S, run: (db: Db, input: z.output<S>) => Promise<string | void>) {
  return async (input: z.input<S>): Promise<Result> => {
    try {
      const db = await ownerDb()
      const parsed = schema.safeParse(input)
      if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Check the form and try again.' }
      const message = await run(db, parsed.data)
      revalidatePath('/dashboard', 'layout')
      return { ok: true, message: message || undefined }
    } catch (e) {
      if (e instanceof NotAuthorized) return { ok: false, error: 'Your session has ended. Sign in again to continue.' }
      if (e instanceof Problem) return { ok: false, error: e.message }
      console.error('action failed', e instanceof Error ? e.name : 'unknown')
      return { ok: false, error: 'That didn’t save. Check your connection and try again.' }
    }
  }
}

/** Marks a change for the spreadsheet and sends it once the response is out. */
async function queue(db: Db) {
  const on = sheetsConfigured() && (await readSettings(db)).mode === 'live'
  if (on) after(() => sync(db, 'push'))
  return on
}

const id = z.uuid()
const text = (max = 4000) => z.string().trim().max(max, `Keep this under ${max} characters.`)
const required = (label: string, max = 300) => text(max).min(1, `${label} can’t be empty.`)
const day = z.string().refine(isDay, 'Enter a valid date.')
const optionalDay = z.union([day, z.literal('')]).nullish().transform((v) => v || null)
const number = z.number('Enter a number.').finite().min(-1e12).max(1e12).nullable()
const link = z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Enter a full link starting with https://' }).max(2000)])

// Goals

export const saveGoal = ownerAction(
  z.object({
    id: id.optional(), year: z.number().int().min(2026).max(2100), quarter: z.number().int().min(1).max(4), pillarId: id, title: required('The goal'),
    target: number.refine((v) => v === null || v > 0, 'The target must be above zero.'), unit: text(40), actual: number, major: z.boolean(), deadline: optionalDay,
    override: z.enum(['blocked', 'deferred']).nullable(), nextAction: text(), notes: text(), obstacles: text(),
  }),
  async (db, { id: goalId, ...g }) => {
    const current = goalId ? (await db.select().from(goals).where(eq(goals.id, goalId)))[0] : null
    if (goalId && !current) throw new Problem('That goal no longer exists.')
    if (g.major && !current?.major) {
      const majors = (await getGoals(g.year, g.quarter)).filter((x) => x.major && x.id !== goalId)
      if (majors.length >= 3) throw new Problem('This quarter already has three major outcomes. Make one of them supporting first.')
    }
    if (current?.derived) g.actual = current.actual
    const dirty = Boolean(current?.externalId) && (await queue(db))
    const row = goalId
      ? (await db.update(goals).set({ ...g, ...(current!.externalId ? { year: current!.year, quarter: current!.quarter, pillarId: current!.pillarId } : {}), dirty }).where(eq(goals.id, goalId)).returning())[0]
      : (await db.insert(goals).values({ ...g, sort: 999 }).returning())[0]
    if (row.actual !== null && row.actual !== current?.actual) {
      const today = todayIn((await readSettings(db)).timeZone)
      await db.insert(goalHistory).values({ goalId: row.id, day: today, actual: row.actual }).onConflictDoUpdate({ target: [goalHistory.goalId, goalHistory.day], set: { actual: row.actual } })
    }
    return goalId ? 'Goal saved' : 'Goal created'
  },
)
export const archiveGoal = ownerAction(z.object({ id, archived: z.boolean() }), async (db, g) => {
  await db.update(goals).set({ archivedAt: g.archived ? new Date() : null, ...(g.archived ? { major: false } : {}) }).where(eq(goals.id, g.id))
  return g.archived ? 'Goal archived' : 'Goal restored'
})
export const reorderGoals = ownerAction(z.object({ ids: z.array(id).max(200) }), async (db, { ids }) => {
  await db.transaction(async (tx) => { for (const [sort, g] of ids.entries()) await tx.update(goals).set({ sort }).where(eq(goals.id, g)) })
})
export const saveStep = ownerAction(
  z.object({ goalId: id.nullable(), kind: z.enum(['milestone', 'task']), title: required('The title'), due: optionalDay }),
  async (db, s) => { await db.insert(steps).values(s); return s.kind === 'task' ? 'Task added' : 'Milestone added' },
)
export const toggleStep = ownerAction(z.object({ id, done: z.boolean() }), async (db, s) => { await db.update(steps).set({ doneAt: s.done ? new Date() : null }).where(eq(steps.id, s.id)) })
export const deleteStep = ownerAction(z.object({ id }), async (db, s) => { await db.delete(steps).where(eq(steps.id, s.id)) })
export const saveDoc = ownerAction(z.object({ goalId: id, label: required('The name', 120), url: link.refine(Boolean, 'Add the link.') }), async (db, d) => { await db.insert(goalDocs).values(d); return 'Document linked' })
export const deleteDoc = ownerAction(z.object({ id }), async (db, d) => { await db.delete(goalDocs).where(eq(goalDocs.id, d.id)) })

// Daily check-in

export const saveCheckIn = ownerAction(
  z.object({ day, values: z.record(id, number), note: z.object({ win: text(1000), blocker: text(1000), focus: text(1000) }).optional() }),
  async (db, input) => {
    const s = await readSettings(db)
    if (daysBetween(todayIn(s.timeZone), input.day) > 0) throw new Problem('You can log today or earlier days, not future ones.')
    const list = await db.select().from(habits)
    const dirty = await queue(db)
    for (const [habitId, value] of Object.entries(input.values)) {
      const h = list.find((x) => x.id === habitId)
      if (!h) continue
      if (value !== null) {
        if (h.gated && !gateOpen(s.gates.business)) throw new Problem(`“${h.name}” is locked until business authorization is confirmed in Settings.`)
        if (value < 0 || (h.max !== null && value > h.max) || (h.kind === 'check' && value !== 0 && value !== 1)) throw new Problem(`Enter ${h.name} between 0 and ${h.kind === 'check' ? 1 : (h.max ?? 'a sensible maximum')}.`)
      }
      const track = dirty && Boolean(h.sheetColumn)
      // Clearing an entry makes the day unreported again. With the sheet connected, the blank has to reach it first.
      if (value === null && !track) await db.delete(habitEntries).where(and(eq(habitEntries.habitId, habitId), eq(habitEntries.day, input.day)))
      else await db.insert(habitEntries).values({ habitId, day: input.day, value, dirty: track }).onConflictDoUpdate({ target: [habitEntries.habitId, habitEntries.day], set: { value, dirty: track } })
    }
    if (input.note) await db.insert(dayNotes).values({ day: input.day, ...input.note, dirty }).onConflictDoUpdate({ target: dayNotes.day, set: { ...input.note, dirty } })
    return 'Check-in saved'
  },
)
export const saveHabit = ownerAction(
  z.object({ id: id.optional(), name: required('The habit name', 80), kind: z.enum(['check', 'number']), unit: text(20), target: z.number().positive('The daily target must be above zero.').max(1e6), gated: z.boolean() }),
  async (db, { id: habitId, ...h }) => {
    if (h.kind === 'check') Object.assign(h, { target: 1, unit: '' })
    if (habitId) await db.update(habits).set({ name: h.name, target: h.target, unit: h.unit, gated: h.gated }).where(eq(habits.id, habitId))
    else await db.insert(habits).values({ ...h, sort: 999 })
    return 'Habit saved'
  },
)
export const archiveHabit = ownerAction(z.object({ id }), async (db, h) => { await db.update(habits).set({ archivedAt: new Date() }).where(eq(habits.id, h.id)); return 'Habit archived. Its history is kept.' })

// Reviews

export const saveReview = ownerAction(
  z.object({
    kind: z.enum(['week', 'quarter']), periodEnd: day, accomplished: text(), heldBack: text(), aheadBehind: text(), change: text(),
    priorities: z.array(text(300)).max(3), metrics: z.record(z.string().max(120), z.union([z.string().max(500), z.number(), z.null()])),
  }),
  async (db, r) => {
    const { timeZone } = await readSettings(db)
    const { year, quarter } = quarterOf(r.periodEnd)
    const { start, end } = quarterBounds(year, quarter)
    const from = r.kind === 'week' ? addDays(r.periodEnd, -6) : start
    const { habits: h, byHabit } = await getHabits(addDays(from, -7), r.periodEnd)
    const summary = weekSummary({
      habits: h, byHabit, weekEnd: r.periodEnd, tasksDone: await countTasksDone(from, r.periodEnd, timeZone),
      goals: await getGoals(year, quarter), elapsed: Math.min(1, (daysBetween(start, r.periodEnd) + 1) / (daysBetween(start, end) + 1)),
    })
    const dirty = r.kind === 'week' && (await queue(db))
    const set = { ...r, priorities: r.priorities.filter(Boolean), summary, dirty, savedAt: new Date() }
    await db.insert(reviews).values(set).onConflictDoUpdate({ target: [reviews.kind, reviews.periodEnd], set })
    return 'Review saved'
  },
)

// Finance

const money = number
export const saveMonth = ownerAction(
  z.object({ monthEnd: day, cash: money, investments: money, retirement: money, otherAssets: money, debts: money, baseline: money, stretch: money, income: money, spending: money, contributions: money, savingsTarget: money, notes: text() }),
  async (db, m) => {
    if (addDays(m.monthEnd, 1).slice(8) !== '01') throw new Problem('Use the last day of the month.')
    const dirty = await queue(db)
    await db.insert(financeMonths).values({ ...m, dirty }).onConflictDoUpdate({ target: financeMonths.monthEnd, set: { ...m, dirty } })
    return 'Month saved'
  },
)

// Career and SeedPay

export const saveItem = ownerAction(
  z.object({
    id: id.optional(), kind: z.enum(Object.keys(KINDS) as [RecordKind, ...RecordKind[]]), title: required('The title'), subtitle: text(200), stage: z.string(), priority: z.number().int().min(1).max(3),
    amount: number, target: number, due: optionalDay, url: link, notes: text(),
  }),
  async (db, { id: itemId, ...r }) => {
    const spec = KINDS[r.kind]
    if (!spec.stages.includes(r.stage)) throw new Problem('Choose a stage from the list.')
    const locked = gateReason(r.kind, r.stage, (await readSettings(db)).gates)
    if (locked) throw new Problem(locked)
    if (itemId) await db.update(records).set(r).where(and(eq(records.id, itemId), eq(records.kind, r.kind)))
    else await db.insert(records).values(r)
    return 'Saved'
  },
)
export const deleteItem = ownerAction(z.object({ id }), async (db, r) => { await db.delete(records).where(eq(records.id, r.id)); return 'Deleted' })

// Journal

export const saveEntry = ownerAction(z.object({ id: id.optional(), day, title: text(200), body: required('The entry', 50_000) }), async (db, { id: entryId, ...e }) => {
  if (entryId) await db.update(journal).set({ ...e, updatedAt: new Date() }).where(eq(journal.id, entryId))
  else await db.insert(journal).values(e)
  return 'Entry saved'
})
export const deleteEntry = ownerAction(z.object({ id }), async (db, e) => { await db.delete(journal).where(eq(journal.id, e.id)); return 'Entry deleted' })

// Settings and sync

export const saveSettings = ownerAction(
  z.object({
    timeZone: z.string().refine((v) => Intl.supportedValuesOf('timeZone').includes(v), 'Choose a time zone from the list.'),
    gates: z.object({ business: z.enum(GATE_STATES), employment: z.enum(GATE_STATES) }),
    reminders: z.object({ cadence: z.enum(['off', 'daily', 'weekly']), weekday: z.number().int().min(0).max(6) }),
  }),
  async (db, s) => { await writeSettings(db, s); return 'Settings saved' },
)
export const renamePillar = ownerAction(z.object({ id, name: required('The pillar name', 80) }), async (db, p) => {
  await db.update(pillars).set({ name: p.name }).where(eq(pillars.id, p.id)).catch(() => { throw new Problem('Another pillar already has that name.') })
  return 'Pillar renamed'
})
export const runSync = ownerAction(z.object({}), async (db) => {
  if (!sheetsConfigured()) throw new Problem('Add the three GOOGLE_ sheet variables to your host first. Settings lists them.')
  const r = await sync(db, 'full')
  revalidatePath('/dashboard', 'layout')
  if (!r.ok) throw new Problem(r.message)
  return r.message
})
export const useSampleData = ownerAction(z.object({}), async (db) => {
  if ((await readSettings(db)).mode === 'live') throw new Problem('Sample data can’t replace your own records.')
  await loadSample(db)
  return 'Sample data reloaded'
})
export const beginFresh = ownerAction(z.object({}), async (db) => {
  if ((await readSettings(db)).mode === 'live') throw new Problem('You are already using your own records.')
  await startFresh(db)
  return 'Sample data cleared. This is your space now.'
})
export const markRead = ownerAction(z.object({ id }), async (db, m) => { await db.update(contactMessages).set({ readAt: new Date() }).where(eq(contactMessages.id, m.id)) })

/** Public portfolio text. Blank fields fall back to the values in content/site.ts. */
export const saveSite = ownerAction(
  z.object({
    headline: text(160), intro: text(600), now: text(300), email: z.union([z.literal(''), z.email('Enter a valid email address.')]), linkedin: link, github: link,
    resume: z.union([z.literal(''), z.string().regex(/^\/[\w./-]+$/, 'Use a path such as /my-resume.pdf, or a full link.'), link]),
  } satisfies Record<keyof typeof SITE_FIELDS, z.ZodType>),
  async (db, s) => {
    const value = Object.fromEntries(Object.entries(s).filter(([, v]) => v))
    await db.insert(settings).values({ key: 'site', value }).onConflictDoUpdate({ target: settings.key, set: { value } })
    revalidateTag('site', 'max')
    revalidatePath('/', 'layout')
    return 'Public site updated'
  },
)

export async function whoAmI() {
  return (await getOwner())?.email ?? null
}
