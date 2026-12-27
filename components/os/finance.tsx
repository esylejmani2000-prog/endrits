'use client'

import { useMemo, useState } from 'react'
import { netWorth, saved } from '@/lib/os/calc'
import { addDays, formatDay, monthEnd, OS_YEAR } from '@/lib/os/dates'
import { saveMonth } from '@/server/actions'
import { amount } from '@/lib/os/format'
import type { Month } from '@/server/queries'
import { Icon } from '../icons'
import { FlowChart, Key, WorthChart } from './charts'
import { Dialog, Empty, Field, Head, NumberInput, Panel, useAction } from './ui'

const usd = (n: number | null) => (n === null ? '–' : amount(n, '$'))
const M = { month: 'long', year: 'numeric' } as const

export function Finance({ months, today }: { months: Month[]; today: string }) {
  const [edit, setEdit] = useState<string | null>(null)
  const points = useMemo(() => months.map((m) => ({ month: m.monthEnd, actual: netWorth(m), baseline: m.baseline, stretch: m.stretch })), [months])
  const real = points.filter((p) => p.actual !== null)
  const last = real.at(-1)
  const row = months.find((m) => m.monthEnd === last?.month)
  const recent = real.slice(-4)
  const rate = recent.length > 1 ? (recent.at(-1)!.actual! - recent[0].actual!) / (recent.length - 1) : null
  const end = `${OS_YEAR}-12-31`
  const ahead = last ? (OS_YEAR - Number(last.month.slice(0, 4))) * 12 + 12 - Number(last.month.slice(5, 7)) : 0
  const flows = months.filter((m) => m.income !== null || m.spending !== null).slice(-12)
  const kept = flows.map(saved).filter((n) => n !== null)
  const target = row?.savingsTarget ?? null
  const latestSaved = row ? saved(row) : null
  const stat = 'border-t border-line pt-4'
  return (
    <>
      <Head title="Finance"><button type="button" className="btn btn-line btn-small min-h-11" onClick={() => setEdit(monthEnd(Number(today.slice(0, 4)), Number(today.slice(5, 7))))}><Icon name="plus" /> Record a month</button></Head>
      {!last ? <Empty>Record a month’s balances to begin. Net worth needs all five: a missing balance is not treated as zero.</Empty> : (
        <Panel>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-5"><div><p className="text-muted">Net worth, {formatDay(last.month, M)}</p><p className="figure text-5xl">{usd(last.actual)}</p></div><Key items={[{ label: 'Actual', color: 'var(--chart-1)' }, { label: 'Baseline target', color: 'var(--chart-ref)', dash: true }, { label: 'Stretch target', color: 'var(--chart-2)', dash: true }]} /></div>
          <WorthChart data={points} height={320} targets />
          <dl className="mt-7 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <div className={stat}><dt className="text-muted">Against the baseline target</dt><dd className="figure text-2xl">{last.baseline === null ? 'No target set' : `${last.actual! >= last.baseline ? '+' : '−'}${usd(Math.abs(last.actual! - last.baseline))}`}</dd></div>
            <div className={stat}><dt className="text-muted">Against the stretch target</dt><dd className="figure text-2xl">{last.stretch === null ? 'No target set' : `${last.actual! >= last.stretch ? '+' : '−'}${usd(Math.abs(last.actual! - last.stretch))}`}</dd></div>
            <div className={stat}><dt className="text-muted">Saved that month</dt><dd className="figure text-2xl">{usd(latestSaved)}</dd>{target !== null && <dd className="text-[0.95rem] text-muted">Target {usd(target)}</dd>}</div>
            <div className={stat}><dt className="text-muted">Projection for {formatDay(end, M)}</dt><dd className="figure text-2xl">{rate === null ? 'Needs two months' : `About ${usd(Math.round((last.actual! + rate * ahead) / 100) * 100)}`}</dd>{rate !== null && <dd className="text-[0.95rem] text-muted">If the average change of the last {recent.length - 1} {recent.length === 2 ? 'month' : 'months'} continues. An estimate, not a result.</dd>}</div>
          </dl>
        </Panel>
      )}
      {flows.length > 0 && <Panel title="Income and spending" className="mt-6" action={<Key items={[{ label: 'Income', color: 'var(--chart-1)' }, { label: 'Spending', color: 'var(--chart-2)' }]} />}><FlowChart data={flows.map((m) => ({ month: m.monthEnd, income: m.income, spending: m.spending }))} />{kept.length > 0 && <p className="mt-4 text-muted">You kept {usd(kept.reduce((a, b) => a + b, 0))} across {kept.length} recorded {kept.length === 1 ? 'month' : 'months'}.</p>}</Panel>}
      {months.length > 0 && <section className="mt-12" aria-labelledby="table"><h2 id="table" className="mb-4 text-2xl">Every month</h2>
        <div className="relative overflow-x-auto rounded-xl border border-line" tabIndex={0} role="region" aria-label="Monthly records"><table className="w-full min-w-[56rem] border-collapse text-right tabular-nums">
          <thead className="text-muted"><tr>{['Month', 'Net worth', 'Baseline', 'Stretch', 'Income', 'Spending', 'Saved', 'Invested', ''].map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-semibold first:text-left">{h || <span className="sr-only">Edit</span>}</th>)}</tr></thead>
          <tbody>{[...months].reverse().map((m) => <tr key={m.monthEnd} className="border-t border-line hover:bg-wash"><th scope="row" className="px-4 text-left font-normal">{formatDay(m.monthEnd, { month: 'short', year: 'numeric' })}</th>{[netWorth(m), m.baseline, m.stretch, m.income, m.spending, saved(m), m.contributions].map((v, i) => <td key={i} className={`px-4 ${i === 0 ? 'font-semibold' : i < 3 ? 'text-muted' : ''}`}>{usd(v)}</td>)}<td className="px-2"><button type="button" onClick={() => setEdit(m.monthEnd)} aria-label={`Edit ${formatDay(m.monthEnd, M)}`} className="grid size-11 place-items-center rounded-lg text-muted hover:text-accent"><Icon name="edit" className="size-4" /></button></td></tr>)}</tbody>
        </table></div></section>}
      <Dialog open={edit !== null} onClose={() => setEdit(null)} title={edit ? formatDay(edit, M) : ''} wide>{edit && <Editor key={edit} end={edit} month={months.find((m) => m.monthEnd === edit)} onMonth={setEdit} onDone={() => setEdit(null)} />}</Dialog>
    </>
  )
}

const FIELDS = [
  ['Actual balances', [['cash', 'Cash'], ['investments', 'Brokerage and IRA'], ['retirement', 'Retirement plan'], ['otherAssets', 'Other assets'], ['debts', 'Total debts']]],
  ['Money in and out', [['income', 'Net income'], ['spending', 'Total spending'], ['contributions', 'Invested this month']]],
  ['Targets', [['baseline', 'Baseline net worth'], ['stretch', 'Stretch net worth'], ['savingsTarget', 'Savings target']]],
] as const
type Key_ = (typeof FIELDS)[number][1][number][0]

function Editor({ end, month, onMonth, onDone }: { end: string; month?: Month; onMonth: (m: string) => void; onDone: () => void }) {
  const [f, setF] = useState(() => Object.fromEntries(FIELDS.flatMap(([, l]) => l.map(([k]) => [k, month?.[k] ?? null]))) as Record<Key_, number | null>)
  const [notes, setNotes] = useState(month?.notes ?? '')
  const { busy, run, error } = useAction()
  const shift = (n: number) => onMonth(n > 0 ? monthEnd(...parts(addDays(end, 1))) : addDays(`${end.slice(0, 8)}01`, -1))
  const parts = (d: string): [number, number] => [Number(d.slice(0, 4)), Number(d.slice(5, 7))]
  return (
    <form className="grid gap-7" onSubmit={async (e) => { e.preventDefault(); if (await run(() => saveMonth({ monthEnd: end, ...f, notes }))) onDone() }}>
      <div className="flex gap-2"><button type="button" className="btn btn-line btn-small" onClick={() => shift(-1)}>Previous month</button><button type="button" className="btn btn-line btn-small" onClick={() => shift(1)}>Next month</button></div>
      {FIELDS.map(([title, list]) => <fieldset key={title}><legend className="display mb-3 text-xl">{title}</legend><div className="grid gap-4 sm:grid-cols-3">{list.map(([k, l]) => <Field key={k} label={l}>{(p) => <NumberInput {...p} placeholder="Not recorded" value={f[k]} onChange={(n) => setF({ ...f, [k]: n })} />}</Field>)}</div></fieldset>)}
      <p className="text-muted">Net worth from these balances: <b className="text-ink">{usd(netWorth(f))}</b>. Enter 0 where a balance really is zero.</p>
      <Field label="Notes">{(p) => <textarea {...p} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
      {error && <p role="alert" className="text-bad">{error}</p>}
      <button className="btn btn-primary justify-self-start" disabled={busy}>{busy ? 'Saving…' : 'Save month'}</button>
    </form>
  )
}
