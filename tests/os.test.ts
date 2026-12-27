import { describe, expect, it } from 'vitest'
import { consistency, netWorth, overall, pace, progressOf, statusOf, streak, weekSummary } from '@/lib/os/calc'
import { activeQuarter, addDays, fromSerial, monthEnd, todayIn, toSerial, weekEnding } from '@/lib/os/dates'
import { a1, columnName, habitFromHeading, parseDaily, parseGoals, protectFormulas } from '@/lib/os/sheet-map'
import { gateReason } from '@/lib/os/types'

describe('dates', () => {
  it('matches spreadsheet serial dates', () => { expect(fromSerial(46388)).toBe('2027-01-01'); expect(toSerial('2027-01-01')).toBe(46388) })
  it('ends weeks on Sunday', () => { expect(weekEnding('2027-01-01')).toBe('2027-01-03'); expect(weekEnding('2027-01-03')).toBe('2027-01-03') })
  it('counts down to the first quarter before the year starts', () => expect(activeQuarter('2026-12-27')).toMatchObject({ year: 2027, quarter: 1, upcoming: true, startsIn: 5, elapsed: 0 }))
  it('knows the last day of a quarter', () => expect(activeQuarter('2027-03-31')).toMatchObject({ quarter: 1, daysLeft: 0, elapsed: 1 }))
  it('handles leap years and daylight saving', () => { expect(monthEnd(2028, 2)).toBe('2028-02-29'); expect(addDays('2027-03-14', 1)).toBe('2027-03-15') })
  it('uses the owner’s day, not the server’s', () => expect(todayIn('America/Chicago', new Date('2027-01-01T03:00:00Z'))).toBe('2026-12-31'))
})

describe('unreported is not failure', () => {
  const h = { id: 'h', target: 1 }
  it('skips blank days in a streak', () => expect(streak(h, { '2027-01-01': 1, '2027-01-04': 1 }, '2027-01-06')).toBe(2))
  it('ends a streak on a reported miss', () => expect(streak(h, { '2027-01-01': 1, '2027-01-02': 0, '2027-01-03': 1 }, '2027-01-03')).toBe(1))
  it('scores reported entries only', () => expect(consistency([h], { h: { '2027-01-01': 1 } }, '2027-01-01', '2027-01-07')).toEqual({ met: 1, reported: 1, possible: 7, score: 1 }))
  it('has no score when nothing is reported', () => expect(consistency([h], {}, '2027-01-01', '2027-01-07').score).toBeNull())
  it('keeps unreported goals out of overall progress', () => expect(overall([{ target: 10, actual: 5, override: null }, { target: 10, actual: null, override: null }])).toMatchObject({ progress: 0.5, reported: 1, total: 2 }))
  it('treats zero as a report', () => expect(statusOf({ target: 10, actual: 0, override: null })).toBe('in-progress'))
  it('needs every balance for net worth', () => { expect(netWorth({ cash: 1, investments: 1, retirement: null, otherAssets: 0, debts: 0 })).toBeNull(); expect(netWorth({ cash: 10, investments: 5, retirement: 0, otherAssets: 0, debts: 20 })).toBe(-5) })
  it('says so in the weekly summary', () => expect(weekSummary({ habits: [{ ...h, name: 'A' }], byHabit: {}, weekEnd: '2027-01-03', tasksDone: 0, goals: [], elapsed: 0 })).toBe('No habits were reported this week.'))
})

describe('goals', () => {
  it('caps progress and ignores deferred goals', () => { expect(progressOf({ target: 10, actual: 15, override: null })).toBe(1); expect(progressOf({ target: 10, actual: 5, override: 'deferred' })).toBeNull() })
  it('compares progress with time passed', () => { expect(pace(0.2, 0.5)).toBe('behind'); expect(pace(0.5, 0.5)).toBe('on-pace'); expect(pace(0.9, 0.5)).toBe('ahead'); expect(pace(0.5, 0)).toBeNull() })
})

describe('spreadsheet layout', () => {
  it('addresses cells', () => { expect(columnName(27)).toBe('AB'); expect(a1({ tab: 'Q1 Goals', row: 4, col: 5 })).toBe("'Q1 Goals'!F5") })
  it('reads habits from their headings', () => {
    expect(habitFromHeading('Example (0/1)', 3)).toMatchObject({ name: 'Example', kind: 'check' })
    expect(habitFromHeading('Example (0–5)', 3)).toMatchObject({ kind: 'number', max: 5 })
    expect(habitFromHeading('Project min (authorized)', 3)).toMatchObject({ name: 'Project', unit: 'minutes', gated: true })
  })
  it('keeps blank and zero apart', () => expect(parseDaily([['Date', 'A (0/1)', 'B (0/1)'], [46388, 0, '']]).rows[0].values).toEqual([0, null]))
  it('stops when a heading it needs is gone', () => expect(() => parseGoals([['Goal ID', 'Pillar', 'Renamed', 'Target', 'Actual']], [])).toThrow(/missing/))
  it('never writes over a formula', () => {
    const { safe, refused } = protectFormulas([{ tab: 'T', row: 0, col: 0, value: 1 }, { tab: 'T', row: 0, col: 1, value: 2 }], { T: [['=SUM(B1:B9)', 4]] })
    expect(safe.map((w) => w.col)).toEqual([1]); expect(refused.map((w) => w.col)).toEqual([0])
  })
})

describe('authorization gates', () => {
  const closed = { business: 'Not assessed', employment: 'Not assessed' } as const
  it('locks school contacts and revenue', () => { expect(gateReason('school', 'Idea', closed)).toBeTruthy(); expect(gateReason('revenue', 'Planned', closed)).toBeTruthy() })
})
