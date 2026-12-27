'use client'

import { useId, useState } from 'react'

const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const TUITION = 12000

function Slider({ label, value, max, set, note }: { label: string; value: number; max: number; set: (n: number) => void; note?: string }) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4"><label htmlFor={id} className="font-semibold">{label}</label><output htmlFor={id} className="figure text-lg">{usd(value)}</output></div>
      <input id={id} type="range" className="range" min={0} max={max} step={250} value={value} onChange={(e) => set(Number(e.target.value))} aria-valuetext={usd(value)} />
      {note && <p className="text-[0.95rem] text-muted">{note}</p>}
    </div>
  )
}

export function Balance() {
  const [aid, setAid] = useState(2000)
  const [expected, setExpected] = useState(6000)
  const [arrived, setArrived] = useState(1500)
  const net = TUITION - aid
  const plan = Math.min(expected, net)
  const got = Math.min(arrived, plan)
  const waiting = plan - got
  const family = net - plan
  const parts = [
    { label: 'Funding received', value: got, className: 'bg-accent' },
    { label: 'Funding expected, not received', value: waiting, className: 'bg-[repeating-linear-gradient(135deg,var(--accent)_0_2px,transparent_2px_7px)] ring-1 ring-inset ring-accent' },
    { label: 'The family’s share', value: family, className: 'bg-[var(--chart-2)]' },
  ]
  return (
    <div className="grid gap-10 rounded-2xl border border-line bg-surface p-6 sm:p-10 lg:grid-cols-2 lg:gap-16">
      <div className="grid content-start gap-6">
        <p className="flex justify-between font-semibold"><span>Tuition for the year</span><span className="figure text-lg">{usd(TUITION)}</span></p>
        <Slider label="School aid accepted" value={aid} max={6000} set={setAid} />
        <Slider label="State funding expected" value={plan} max={Math.min(10000, net)} set={setExpected} />
        <Slider label="State funding that has arrived" value={got} max={plan} set={setArrived} note="It can’t be more than what was expected." />
      </div>
      <div className="flex flex-col" aria-live="polite">
        <p className="text-muted">Still owed to the school</p>
        <p className="figure text-[clamp(2.8rem,2rem+3.4vw,4.5rem)] leading-none">{usd(net - got)}</p>
        <div className="mt-8 flex h-9 gap-0.5 overflow-hidden rounded-md" aria-hidden="true">{parts.map((p) => p.value > 0 && <div key={p.label} className={`h-full transition-[flex-grow] duration-500 ease-calm ${p.className}`} style={{ flexGrow: p.value, flexBasis: 0 }} />)}</div>
        <dl className="mt-6 grid gap-2">{parts.map((p) => <div key={p.label} className="flex items-center gap-3"><span aria-hidden="true" className={`size-3.5 rounded-sm ${p.className}`} /><dt className="grow">{p.label}</dt><dd className="tabular-nums">{usd(p.value)}</dd></div>)}</dl>
        <p className="mt-6 border-t border-line pt-5 text-muted">{waiting > 0 ? `${usd(waiting)} is on its way, so it counts as owed until it arrives.` : 'All expected funding has arrived, so only the family’s share is left.'} The numbers are illustrative.</p>
      </div>
    </div>
  )
}
