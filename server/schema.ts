import { boolean, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

const id = () => uuid('id').primaryKey().defaultRandom()
const day = (name: string) => date(name, { mode: 'string' })
const at = (name: string) => timestamp(name, { withTimezone: true })

export const pillars = pgTable('pillars', {
  id: id(),
  name: text('name').notNull().unique(),
  sort: integer('sort').notNull().default(0),
})

export const goals = pgTable(
  'goals',
  {
    id: id(),
    /** Goal ID from the spreadsheet; null for goals created here. */
    externalId: text('external_id').unique(),
    year: integer('year').notNull(),
    quarter: integer('quarter').notNull(),
    pillarId: uuid('pillar_id').notNull().references(() => pillars.id),
    title: text('title').notNull(),
    target: doublePrecision('target'),
    unit: text('unit').notNull().default(''),
    /** Null means "not reported", which is different from zero. */
    actual: doublePrecision('actual'),
    /** The spreadsheet calculates this value, so it is read-only here. */
    derived: boolean('derived').notNull().default(false),
    major: boolean('major').notNull().default(false),
    deadline: day('deadline'),
    override: text('override', { enum: ['blocked', 'deferred'] }),
    nextAction: text('next_action').notNull().default(''),
    notes: text('notes').notNull().default(''),
    obstacles: text('obstacles').notNull().default(''),
    sort: integer('sort').notNull().default(0),
    archivedAt: at('archived_at'),
    /** Edited here and not yet written to the spreadsheet. */
    dirty: boolean('dirty').notNull().default(false),
  },
  (t) => [index('goals_period').on(t.year, t.quarter)],
)

export const goalHistory = pgTable(
  'goal_history',
  {
    goalId: uuid('goal_id').notNull().references(() => goals.id, { onDelete: 'cascade' }),
    day: day('day').notNull(),
    actual: doublePrecision('actual').notNull(),
  },
  (t) => [primaryKey({ columns: [t.goalId, t.day] })],
)

export const steps = pgTable('steps', {
  id: id(),
  goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: ['milestone', 'task'] }).notNull(),
  title: text('title').notNull(),
  due: day('due'),
  doneAt: at('done_at'),
  createdAt: at('created_at').notNull().defaultNow(),
})

export const goalDocs = pgTable('goal_docs', {
  id: id(),
  goalId: uuid('goal_id').notNull().references(() => goals.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  url: text('url').notNull(),
})

export const habits = pgTable('habits', {
  id: id(),
  name: text('name').notNull(),
  kind: text('kind', { enum: ['check', 'number'] }).notNull(),
  unit: text('unit').notNull().default(''),
  max: doublePrecision('max'),
  /** A reported day meets the habit at or above this value. */
  target: doublePrecision('target').notNull().default(1),
  /** Column heading in the spreadsheet's daily tab. */
  sheetColumn: text('sheet_column').unique(),
  /** Only loggable while business activity is confirmed as authorized. */
  gated: boolean('gated').notNull().default(false),
  sort: integer('sort').notNull().default(0),
  archivedAt: at('archived_at'),
})

/** No row for a day means "not reported"; it is never read as a miss. */
export const habitEntries = pgTable(
  'habit_entries',
  {
    habitId: uuid('habit_id').notNull().references(() => habits.id, { onDelete: 'cascade' }),
    day: day('day').notNull(),
    value: doublePrecision('value'),
    dirty: boolean('dirty').notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.habitId, t.day] }), index('entries_day').on(t.day)],
)

export const dayNotes = pgTable('day_notes', {
  day: day('day').primaryKey(),
  win: text('win').notNull().default(''),
  blocker: text('blocker').notNull().default(''),
  focus: text('focus').notNull().default(''),
  dirty: boolean('dirty').notNull().default(false),
})

export const reviews = pgTable(
  'reviews',
  {
    id: id(),
    kind: text('kind', { enum: ['week', 'quarter'] }).notNull(),
    /** Last day of the period. */
    periodEnd: day('period_end').notNull(),
    accomplished: text('accomplished').notNull().default(''),
    heldBack: text('held_back').notNull().default(''),
    aheadBehind: text('ahead_behind').notNull().default(''),
    priorities: jsonb('priorities').$type<string[]>().notNull().default([]),
    change: text('change').notNull().default(''),
    /** Counts typed into the weekly tab, keyed by its own column headings. */
    metrics: jsonb('metrics').$type<Record<string, string | number | null>>().notNull().default({}),
    /** Written from recorded data when the review is saved, so it can be compared later. */
    summary: text('summary').notNull().default(''),
    dirty: boolean('dirty').notNull().default(false),
    savedAt: at('saved_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('reviews_period').on(t.kind, t.periodEnd)],
)

export const financeMonths = pgTable('finance_months', {
  monthEnd: day('month_end').primaryKey(),
  isStart: boolean('is_start').notNull().default(false),
  cash: doublePrecision('cash'),
  investments: doublePrecision('investments'),
  retirement: doublePrecision('retirement'),
  otherAssets: doublePrecision('other_assets'),
  debts: doublePrecision('debts'),
  baseline: doublePrecision('baseline'),
  stretch: doublePrecision('stretch'),
  income: doublePrecision('income'),
  spending: doublePrecision('spending'),
  contributions: doublePrecision('contributions'),
  savingsTarget: doublePrecision('savings_target'),
  notes: text('notes').notNull().default(''),
  dirty: boolean('dirty').notNull().default(false),
})

/** Applications, courses, prep, roadmap features, school contacts and revenue milestones. */
export const records = pgTable(
  'records',
  {
    id: id(),
    kind: text('kind', { enum: ['application', 'course', 'prep', 'feature', 'school', 'revenue'] }).notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle').notNull().default(''),
    stage: text('stage').notNull(),
    priority: integer('priority').notNull().default(2),
    amount: doublePrecision('amount'),
    target: doublePrecision('target'),
    due: day('due'),
    url: text('url').notNull().default(''),
    notes: text('notes').notNull().default(''),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [index('records_kind').on(t.kind)],
)

export const journal = pgTable('journal', {
  id: id(),
  day: day('day').notNull(),
  title: text('title').notNull().default(''),
  body: text('body').notNull(),
  updatedAt: at('updated_at').notNull().defaultNow(),
})

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
})

export const syncRuns = pgTable('sync_runs', {
  id: id(),
  startedAt: at('started_at').notNull().defaultNow(),
  finishedAt: at('finished_at'),
  ok: boolean('ok'),
  pulled: integer('pulled').notNull().default(0),
  pushed: integer('pushed').notNull().default(0),
  message: text('message').notNull().default(''),
})

export const contactMessages = pgTable('contact_messages', {
  id: id(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  message: text('message').notNull(),
  /** Salted hash, used only to slow down repeat senders. */
  sender: text('sender').notNull(),
  readAt: at('read_at'),
  createdAt: at('created_at').notNull().defaultNow(),
})
