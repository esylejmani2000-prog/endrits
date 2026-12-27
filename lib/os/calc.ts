import { addDays, range } from './dates'

export type Status = 'achieved' | 'in-progress' | 'blocked' | 'deferred' | 'not-reported'
export const STATUS_LABEL: Record<Status, string> = {
  achieved: 'Completed',
  'in-progress': 'In progress',
  blocked: 'Blocked',
  deferred: 'Deferred',
  'not-reported': 'Not reported',
}

interface GoalLike { target: number | null; actual: number | null; override: 'blocked' | 'deferred' | null }

/** Same rules as the spreadsheet: a blocked, deferred or unreported goal has no progress, not zero progress. */
export function progressOf(g: GoalLike): number | null {
  if (g.override || g.actual === null || g.target === null || g.target <= 0) return null
  return Math.max(0, Math.min(1, g.actual / g.target))
}
export function statusOf(g: GoalLike): Status {
  if (g.override) return g.override
  if (g.actual === null) return 'not-reported'
  return (progressOf(g) ?? 0) >= 1 ? 'achieved' : 'in-progress'
}
export function overall(goals: GoalLike[]) {
  const counts: Record<Status, number> = { achieved: 0, 'in-progress': 0, blocked: 0, deferred: 0, 'not-reported': 0 }
  const reported: number[] = []
  for (const g of goals) {
    counts[statusOf(g)]++
    const p = progressOf(g)
    if (p !== null) reported.push(p)
  }
  return {
    counts,
    total: goals.length,
    reported: reported.length,
    progress: reported.length ? reported.reduce((a, b) => a + b, 0) / reported.length : null,
  }
}
/** Ahead or behind compares progress with how much of the quarter has passed. */
export function pace(progress: number | null, elapsed: number): 'ahead' | 'on-pace' | 'behind' | null {
  if (progress === null || elapsed <= 0) return null
  if (progress >= 1) return 'ahead'
  const gap = progress - elapsed
  return gap > 0.1 ? 'ahead' : gap < -0.1 ? 'behind' : 'on-pace'
}

export interface HabitLike { id: string; target: number }
export type Entries = Record<string, number> // day -> value, for one habit

export const met = (h: HabitLike, value: number) => value >= h.target

/**
 * Consecutive reported days that met the habit. A day with no entry is skipped:
 * it neither extends nor breaks the streak. Only a reported miss ends it.
 */
export function streak(h: HabitLike, entries: Entries, today: string) {
  let count = 0
  for (const day of Object.keys(entries).filter((d) => d <= today).sort().reverse()) {
    if (!met(h, entries[day])) break
    count++
  }
  return count
}

export interface Consistency { met: number; reported: number; possible: number; score: number | null }
/** Score covers reported entries only; `possible` shows how much was left unreported. */
export function consistency(habits: HabitLike[], byHabit: Record<string, Entries>, from: string, to: string): Consistency {
  let ok = 0
  let reported = 0
  const days = range(from, to)
  for (const h of habits)
    for (const d of days) {
      const v = byHabit[h.id]?.[d]
      if (v === undefined) continue
      reported++
      if (met(h, v)) ok++
    }
  return { met: ok, reported, possible: habits.length * days.length, score: reported ? ok / reported : null }
}

export interface MonthLike {
  cash: number | null; investments: number | null; retirement: number | null; otherAssets: number | null; debts: number | null
}
/** Needs all five balances, as the spreadsheet does: a missing balance is not a zero. */
export function netWorth(m: MonthLike) {
  const parts = [m.cash, m.investments, m.retirement, m.otherAssets, m.debts]
  if (parts.some((p) => p === null)) return null
  return m.cash! + m.investments! + m.retirement! + m.otherAssets! - m.debts!
}
export const saved = (m: { income: number | null; spending: number | null }) => (m.income === null || m.spending === null ? null : m.income - m.spending)

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** Plain sentences built only from recorded numbers. */
export function weekSummary(input: {
  habits: (HabitLike & { name: string })[]
  byHabit: Record<string, Entries>
  weekEnd: string
  tasksDone: number
  goals: (GoalLike & { title: string })[]
  elapsed: number
}) {
  const from = addDays(input.weekEnd, -6)
  const now = consistency(input.habits, input.byHabit, from, input.weekEnd)
  const before = consistency(input.habits, input.byHabit, addDays(from, -7), addDays(from, -1))
  const lines: string[] = []
  if (now.score === null) lines.push('No habits were reported this week.')
  else {
    let line = `You met ${now.met} of ${plural(now.reported, 'reported habit entry', 'reported habit entries')} (${Math.round(now.score * 100)}%).`
    if (before.score !== null) {
      const diff = Math.round((now.score - before.score) * 100)
      line += diff === 0 ? ' That matches the week before.' : ` That is ${Math.abs(diff)} points ${diff > 0 ? 'higher' : 'lower'} than the week before.`
    }
    lines.push(line)
    const per = input.habits
      .map((h) => ({ name: h.name, ...consistency([h], input.byHabit, from, input.weekEnd) }))
      .filter((h) => h.reported >= 3)
      .sort((a, b) => b.score! - a.score!)
    if (per.length >= 2 && per[0].score! > per.at(-1)!.score!) lines.push(`Strongest: ${per[0].name}. Most room to grow: ${per.at(-1)!.name}.`)
  }
  if (input.tasksDone) lines.push(`You finished ${plural(input.tasksDone, 'task')}.`)
  const paces = input.goals.map((g) => pace(progressOf(g), input.elapsed))
  const ahead = paces.filter((p) => p === 'ahead').length
  const behind = paces.filter((p) => p === 'behind').length
  if (ahead || behind) lines.push(`${plural(ahead, 'goal is', 'goals are')} ahead of pace and ${behind} behind.`)
  return lines.join(' ')
}
