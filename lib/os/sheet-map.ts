import { fromSerial, isDay } from './dates'

/**
 * Reads the layout of the goal spreadsheet from its own headings. Nothing about the
 * owner's pillars, habits or review questions is written in this (public) code.
 */
export type Cell = string | number | boolean | null | undefined
export type Grid = Cell[][]

export const TABS = { goals: (q: number) => `Q${q} Goals`, daily: 'Daily Check-in', weekly: 'Weekly Review', finance: 'Finance' }

const norm = (c: Cell) => String(c ?? '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()
export const isBlank = (c: Cell) => c === null || c === undefined || c === ''
export const num = (c: Cell) => (typeof c === 'number' && Number.isFinite(c) ? c : null)
export const str = (c: Cell) => (isBlank(c) ? '' : String(c))
export const dayOf = (c: Cell) => (typeof c === 'number' ? fromSerial(c) : isDay(c) ? c : null)

/** 0 -> A, 26 -> AA */
export function columnName(i: number) {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}
export function headerRow(grid: Grid, first: string) {
  const row = grid.findIndex((r) => norm(r[0]) === first)
  if (row < 0) throw new Error(`Could not find the "${first}" heading`)
  return row
}
const find = (header: Cell[], ...names: string[]) => header.findIndex((h) => names.includes(norm(h)))

export interface SheetGoal {
  externalId: string; pillar: string; title: string; target: number | null; unit: string; actual: number | null
  derived: boolean; override: 'blocked' | 'deferred' | null; nextAction: string; notes: string; row: number
}
export function parseGoals(values: Grid, formulas: Grid) {
  const h = headerRow(values, 'goal id')
  const head = values[h]
  const col = {
    pillar: find(head, 'pillar'), title: find(head, 'goal / outcome', 'goal'), target: find(head, 'target'), unit: find(head, 'unit'),
    actual: find(head, 'actual'), override: find(head, 'override'), next: find(head, 'next action / meaning', 'next action'), notes: find(head, 'evidence / notes', 'notes'),
  }
  if (col.pillar < 0 || col.title < 0 || col.target < 0 || col.actual < 0) throw new Error('The goals tab is missing one of: Pillar, Goal / outcome, Target, Actual')
  const goals: SheetGoal[] = []
  for (let r = h + 1; r < values.length; r++) {
    const v = values[r] ?? []
    const id = str(v[0]).trim()
    if (!/^Q[1-4]-/.test(id) || !str(v[col.title])) continue
    const o = norm(v[col.override])
    goals.push({
      externalId: id, pillar: str(v[col.pillar]).trim(), title: str(v[col.title]), target: num(v[col.target]), unit: str(v[col.unit]),
      actual: num(v[col.actual]), derived: str(formulas[r]?.[col.actual]).startsWith('='),
      override: o === 'blocked' || o === 'deferred' ? o : null, nextAction: str(v[col.next]), notes: str(v[col.notes]), row: r,
    })
  }
  return { goals, col, header: h }
}

export interface SheetHabit { name: string; sheetColumn: string; kind: 'check' | 'number'; unit: string; max: number | null; gated: boolean; col: number }

/** "Something (0/1)" is a checkbox, "Something (0–5)" has a maximum, "Something minutes" has a unit. */
export function habitFromHeading(heading: string, col: number): SheetHabit {
  const inside = /\(([^)]*)\)/.exec(heading)?.[1] ?? ''
  const base = heading.replace(/\([^)]*\)/g, '').trim()
  const upTo = /^0\s*[–-]\s*(\d+)$/.exec(inside)
  const kind = inside === '0/1' ? 'check' : 'number'
  const unit = /\$/.test(base) ? '$' : (/\b(minutes|min|hours|pages|units)\b/i.exec(base)?.[1].toLowerCase().replace(/^min$/, 'minutes') ?? '')
  const name = base.replace(/\b(minutes|min|hours|pages)\b|\$/gi, '').trim() || base
  return { name: name[0].toUpperCase() + name.slice(1), sheetColumn: heading, kind, unit, max: upTo ? Number(upTo[1]) : null, gated: /authori[sz]ed/i.test(inside), col }
}
export function parseDaily(values: Grid) {
  const h = headerRow(values, 'date')
  const head = values[h]
  const text = { win: -1, blocker: -1, focus: -1 }
  const habits: SheetHabit[] = []
  for (let c = 1; c < head.length; c++) {
    const n = norm(head[c])
    if (!n || n === 'quarter' || n === 'week ending') continue
    if (/\bwin\b/.test(n)) text.win = c
    else if (/blocker/.test(n)) text.blocker = c
    else if (/focus/.test(n)) text.focus = c
    else habits.push(habitFromHeading(str(head[c]).trim(), c))
  }
  const rows: { day: string; row: number; values: (number | null)[]; win: string; blocker: string; focus: string }[] = []
  for (let r = h + 1; r < values.length; r++) {
    const v = values[r] ?? []
    const day = dayOf(v[0])
    if (!day) continue
    const t = (c: number) => (c < 0 ? '' : str(v[c]))
    rows.push({ day, row: r, values: habits.map((x) => num(v[x.col])), win: t(text.win), blocker: t(text.blocker), focus: t(text.focus) })
  }
  return { habits, rows, text }
}

export function parseWeekly(values: Grid, formulas: Grid) {
  const h = headerRow(values, 'week ending')
  const head = values[h]
  const col = { wins: find(head, 'wins'), blockers: find(head, 'blockers'), next: find(head, 'next 3 actions', 'next actions') }
  const metrics: { heading: string; col: number }[] = []
  for (let c = 1; c < head.length; c++) {
    const n = norm(head[c])
    if (!n || n === 'quarter' || n === 'reported date' || Object.values(col).includes(c)) continue
    if (values.length > h + 1 && str(formulas[h + 1]?.[c]).startsWith('=')) continue
    metrics.push({ heading: str(head[c]).trim(), col: c })
  }
  const rows: { periodEnd: string; row: number; metrics: Record<string, string | number | null>; wins: string; blockers: string; next: string }[] = []
  for (let r = h + 1; r < values.length; r++) {
    const v = values[r] ?? []
    const periodEnd = dayOf(v[0])
    if (!periodEnd) continue
    const m: Record<string, string | number | null> = {}
    for (const x of metrics) if (!isBlank(v[x.col])) m[x.heading] = v[x.col] as string | number
    rows.push({ periodEnd, row: r, metrics: m, wins: str(v[col.wins]), blockers: str(v[col.blockers]), next: str(v[col.next]) })
  }
  return { metrics, rows, col }
}

export const FINANCE_COLUMNS = {
  cash: ['cash'], investments: ['brokerage / ira', 'investments', 'brokerage'], retirement: ['401(k) / retirement', 'retirement'], otherAssets: ['other assets'],
  debts: ['total debts', 'debts'], baseline: ['baseline path', 'baseline'], stretch: ['stretch path', 'stretch'], income: ['net income', 'income'], spending: ['total spending', 'spending'],
} as const
export type FinanceField = keyof typeof FINANCE_COLUMNS

export function parseFinance(values: Grid) {
  const h = headerRow(values, 'month end')
  const head = values[h]
  const col = Object.fromEntries(Object.entries(FINANCE_COLUMNS).map(([k, names]) => [k, find(head, ...names)])) as Record<FinanceField, number>
  const notes = find(head, 'notes')
  const quarter = find(head, 'quarter')
  const rows: ({ monthEnd: string; row: number; isStart: boolean; notes: string } & Record<FinanceField, number | null>)[] = []
  for (let r = h + 1; r < values.length; r++) {
    const v = values[r] ?? []
    const raw = dayOf(v[0])
    if (!raw) continue
    const fields = Object.fromEntries(Object.entries(col).map(([k, c]) => [k, c < 0 ? null : num(v[c])])) as Record<FinanceField, number | null>
    rows.push({ monthEnd: raw, row: r, isStart: norm(v[quarter]) === 'start', notes: notes < 0 ? '' : str(v[notes]), ...fields })
  }
  return { rows, col: { ...col, notes } }
}

export interface CellWrite { tab: string; row: number; col: number; value: string | number }
export const a1 = (w: { tab: string; row: number; col: number }) => `'${w.tab.replace(/'/g, "''")}'!${columnName(w.col)}${w.row + 1}`

/** Splits writes into safe ones and ones that would replace a formula. */
export function protectFormulas(writes: CellWrite[], formulas: Record<string, Grid>) {
  const safe: CellWrite[] = []
  const refused: CellWrite[] = []
  for (const w of writes) (str(formulas[w.tab]?.[w.row]?.[w.col]).startsWith('=') ? refused : safe).push(w)
  return { safe, refused }
}
