'use client'

import { Bar as RBar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDay } from '@/lib/os/dates'
import { amount } from '@/lib/os/format'

const axis = { stroke: 'var(--line)', tick: { fill: 'var(--muted)', fontSize: 13 }, tickLine: false } as const
const short = (n: number) => (Math.abs(n) >= 1000 ? `$${Math.round(n / 100) / 10}k` : `$${n}`)

const month = (d: string) => (d.slice(5, 7) === '01' ? `Jan ${d.slice(0, 4)}` : formatDay(d, { month: 'short' }))

interface Tip { active?: boolean; label?: string | number; payload?: readonly { name?: unknown; value?: unknown; color?: string; dataKey?: unknown }[] }
const box = (unit: string, day: Intl.DateTimeFormatOptions) => function Box({ active, label, payload }: Tip) {
  const rows = payload?.filter((p) => typeof p.value === 'number')
  if (!active || !rows?.length) return null
  return <div className="rounded-lg border border-line bg-raised px-3 py-2 text-[0.95rem] shadow-xl"><p className="font-semibold">{formatDay(String(label), day)}</p>{rows.map((p) => <p key={String(p.dataKey)} className="flex items-center justify-between gap-5"><span className="flex items-center gap-2"><span className="h-0.5 w-3" style={{ background: p.color }} />{String(p.name)}</span><span className="tabular-nums">{amount(p.value as number, unit)}</span></p>)}</div>
}
const MONTH: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' }
const MoneyTip = box('$', MONTH)
const DAY: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }

export function Key({ items }: { items: { label: string; color: string; dash?: boolean }[] }) {
  return <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem] text-muted">{items.map((i) => <li key={i.label} className="flex items-center gap-2"><svg width="22" height="4" aria-hidden="true"><line x1="0" x2="22" y1="2" y2="2" stroke={i.color} strokeWidth="2.5" strokeDasharray={i.dash ? '4 3' : undefined} /></svg>{i.label}</li>)}</ul>
}

export interface WorthPoint { month: string; actual: number | null; baseline?: number | null; stretch?: number | null }
export function WorthChart({ data, height = 240, targets }: { data: WorthPoint[]; height?: number; targets?: boolean }) {
  return (
    <div role="img" aria-label={`Net worth by month. Latest recorded: ${amount(data.findLast((d) => d.actual !== null)?.actual ?? 0, '$')}.`}>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" {...axis} tickFormatter={month} minTickGap={28} />
          <YAxis {...axis} axisLine={false} width={52} tickFormatter={short} domain={[(m: number) => Math.min(0, m), 'auto']} />
          <Tooltip content={<MoneyTip />} cursor={{ stroke: 'var(--line-strong)' }} />
          {targets && <Line name="Stretch target" dataKey="stretch" stroke="var(--chart-2)" strokeWidth={2} strokeDasharray="4 3" dot={false} isAnimationActive={false} />}
          {targets && <Line name="Baseline target" dataKey="baseline" stroke="var(--chart-ref)" strokeWidth={2} strokeDasharray="4 3" dot={false} isAnimationActive={false} />}
          <Line name="Actual" dataKey="actual" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--chart-1)', strokeWidth: 0 }} activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
export function FlowChart({ data }: { data: { month: string; income: number | null; spending: number | null }[] }) {
  return (
    <div role="img" aria-label="Income and spending by month">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" {...axis} tickFormatter={month} />
          <YAxis {...axis} axisLine={false} width={52} tickFormatter={short} />
          <Tooltip content={<MoneyTip />} cursor={{ fill: 'var(--wash)' }} />
          <RBar name="Income" dataKey="income" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          <RBar name="Spending" dataKey="spending" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
export function TrendChart({ data, unit, target }: { data: { day: string; actual: number }[]; unit: string; target: number | null }) {
  const tip = box(unit, DAY)
  return (
    <div role="img" aria-label={`Progress over time, from ${amount(data[0].actual, unit)} to ${amount(data.at(-1)!.actual, unit)}`}>
      <ResponsiveContainer width="100%" height={170}>
        <LineChart data={data} margin={{ top: 14, right: 12, bottom: 0, left: 0 }}>
          <XAxis dataKey="day" {...axis} tickFormatter={(d) => formatDay(d)} minTickGap={30} />
          <YAxis {...axis} axisLine={false} width={48} domain={[0, (m: number) => Math.max(m, target ?? 0)]} tickFormatter={(n) => (unit === '$' ? short(n) : unit === '%' ? `${Math.round(n * 100)}%` : n)} />
          <Tooltip content={tip} cursor={{ stroke: 'var(--line-strong)' }} />
          {target !== null && <ReferenceLine y={target} stroke="var(--chart-ref)" strokeDasharray="4 3" label={{ value: 'Target', position: 'insideTopLeft', fill: 'var(--muted)', fontSize: 13 }} />}
          <Line name="Actual" dataKey="actual" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--chart-1)', strokeWidth: 0 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
