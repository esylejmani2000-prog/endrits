'use client'

import { useState } from 'react'
import { Engraving, type Pattern } from '../engraving'
import { Icon } from '../icons'

export interface Step { name: string; title: string; text: string; before?: string }
export const approval: Step[] = [
  { name: 'Request', title: 'A staff member fills in one form', text: 'What is needed, why, and roughly what it costs.', before: 'An email, or a printed form left on a desk.' },
  { name: 'Context', title: 'The request meets its budget', text: 'It is logged with the relevant budget next to it.', before: 'Budgets lived in a separate spreadsheet.' },
  { name: 'Approval', title: 'It goes to the right person', text: 'They approve it or send it back, and both outcomes are recorded.', before: 'Approvals stalled, and nobody could see where.' },
  { name: 'Record', title: 'The paperwork files itself', text: 'The decision and its documents are saved in a set place.', before: 'Records were inconsistent.' },
  { name: 'Payment', title: 'Receipts are matched', text: 'Receipts and reimbursements are tracked against the original request.', before: 'Matching receipts meant searching old threads.' },
]
export const interviews: Step[] = [
  { name: 'Listen', title: 'Interview', text: 'More than 50 conversations over the life of the project.' },
  { name: 'Find', title: 'Name the gap', text: 'Look for where existing material leaves a student stuck.' },
  { name: 'Choose', title: 'Decide what matters', text: 'Rank the ideas, write the specification and leave the rest out.' },
  { name: 'Release', title: 'Ship a small version', text: 'Weekly sprints led to eight prototype releases in ten months.' },
  { name: 'Watch', title: 'See what students do', text: 'Use engagement to decide the next question to ask, then go back to listening.' },
]

export function Stepper({ steps, pattern, loop }: { steps: Step[]; pattern: Pattern; loop?: boolean }) {
  const [on, setOn] = useState(0)
  const s = steps[on]
  const last = on === steps.length - 1
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 sm:p-10">
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
        {steps.map((x, i) => (
          <li key={x.name}>
            <button type="button" onClick={() => setOn(i)} aria-current={i === on ? 'step' : undefined} className="group w-full pt-1 text-left">
              <span className={`block h-1 rounded-full transition-colors duration-500 ${i <= on ? 'bg-accent' : 'bg-line'}`} />
              <span className="block py-3 text-[0.8rem] font-semibold text-muted group-hover:text-ink group-aria-[current]:text-accent sm:text-base">{x.name}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-6 grid items-center gap-8 sm:grid-cols-[minmax(0,1fr)_15rem]" aria-live="polite">
        <div className="min-h-52">
          <p className="display text-[clamp(1.7rem,1.3rem+1.6vw,2.6rem)] leading-tight">{s.title}</p>
          <p className="mt-3 max-w-[32rem] text-lg text-muted">{s.text}</p>
          {s.before && <p className="mt-5 border-t border-line pt-4 text-muted"><span className="font-semibold text-ink">Before: </span>{s.before}</p>}
        </div>
        <Engraving pattern={[pattern[0] + on * 2, pattern[1], Math.min(6, 2 + on)]} alpha={0.75} className="aspect-square w-full max-sm:hidden" />
      </div>
      <button type="button" onClick={() => setOn(last ? 0 : on + 1)} className="btn btn-line mt-6">{last ? (loop ? 'Go round again' : 'Start over') : `Next: ${steps[on + 1].name.toLowerCase()}`} <Icon name="arrow" className="size-4" /></button>
    </div>
  )
}
