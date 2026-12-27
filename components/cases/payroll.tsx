'use client'

import { useState } from 'react'

const views = {
  Before: [['Gather the figures', 'by hand'], ['Copy them into the report', 'by hand'], ['Check for mistakes', 'by hand'], ['Send it to managers', 'by hand']],
  After: [['Gather the figures', 'by script'], ['Build the report', 'by script'], ['Review the result', 'by a person'], ['Send it to managers', 'by script']],
} as const

export function Payroll() {
  const [view, setView] = useState<keyof typeof views>('Before')
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 sm:p-10">
      <div role="group" aria-label="Compare the process" className="inline-flex rounded-lg border border-strong p-1">
        {(Object.keys(views) as (keyof typeof views)[]).map((v) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)} className="min-h-11 rounded-md px-6 font-semibold transition-colors aria-pressed:bg-accent aria-pressed:text-on-accent">{v}</button>)}
      </div>
      <ol className="mt-8 grid gap-px overflow-hidden rounded-xl bg-line sm:grid-cols-4" aria-live="polite">
        {views[view].map(([what, how], i) => (
          <li key={i} className="flex min-h-36 flex-col justify-between bg-surface p-5">
            <span className="display text-xl leading-snug">{what}</span>
            <span className={`mt-4 font-semibold ${how === 'by script' ? 'text-accent' : 'text-muted'}`}>{how}</span>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-muted">{view === 'Before' ? 'Repeated every two weeks, for each report.' : 'A person still reviews the result. The retyping is gone.'} This is a simplified view of the process.</p>
    </div>
  )
}
