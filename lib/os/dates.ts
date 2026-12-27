/** All days are plain YYYY-MM-DD strings in the owner's time zone, never Date objects with a hidden offset. */
export const OS_YEAR = 2027

const toUtc = (day: string) => new Date(`${day}T00:00:00Z`)
const fromUtc = (d: Date) => d.toISOString().slice(0, 10)

export function todayIn(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
export function addDays(day: string, n: number) {
  const d = toUtc(day)
  d.setUTCDate(d.getUTCDate() + n)
  return fromUtc(d)
}
export const daysBetween = (from: string, to: string) => Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000)

export function range(from: string, to: string) {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}
/** Weeks end on Sunday, matching the spreadsheet. */
export function weekEnding(day: string) {
  return addDays(day, (7 - toUtc(day).getUTCDay()) % 7)
}
export const quarterOf = (day: string) => ({ year: Number(day.slice(0, 4)), quarter: Math.floor((Number(day.slice(5, 7)) - 1) / 3) + 1 })

export function quarterBounds(year: number, quarter: number) {
  const start = `${year}-${String((quarter - 1) * 3 + 1).padStart(2, '0')}-01`
  const next = quarter === 4 ? `${year + 1}-01-01` : `${year}-${String(quarter * 3 + 1).padStart(2, '0')}-01`
  return { start, end: addDays(next, -1) }
}
/** The quarter to work in: before the system's year starts, that is its first quarter. */
export function activeQuarter(today: string) {
  const { year, quarter } = today < `${OS_YEAR}-01-01` ? { year: OS_YEAR, quarter: 1 } : quarterOf(today)
  const { start, end } = quarterBounds(year, quarter)
  const total = daysBetween(start, end) + 1
  const upcoming = today < start
  return {
    year, quarter, start, end, total, upcoming,
    startsIn: upcoming ? daysBetween(today, start) : 0,
    daysLeft: upcoming ? total : daysBetween(today, end),
    elapsed: upcoming ? 0 : (daysBetween(start, today) + 1) / total,
  }
}
export function monthEnd(year: number, month: number) {
  return fromUtc(new Date(Date.UTC(year, month, 0)))
}
/** Google Sheets stores days as a count from 1899-12-30. */
export const fromSerial = (n: number) => addDays('1899-12-30', Math.floor(n))
export const toSerial = (day: string) => daysBetween('1899-12-30', day)

export function formatDay(day: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...opts }).format(toUtc(day))
}
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(toUtc(v).getTime()) && fromUtc(toUtc(v)) === v
