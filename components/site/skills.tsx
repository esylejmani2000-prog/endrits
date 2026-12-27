'use client'

import Link from 'next/link'
import { useRef, useState, type KeyboardEvent } from 'react'
import { skillGroups } from '@/content/profile'

export function Skills() {
  const [on, setOn] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const key = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? skillGroups.length - 1 : step ? (on + step + skillGroups.length) % skillGroups.length : null
    if (to === null) return
    e.preventDefault()
    setOn(to)
    tabs.current[to]?.focus()
  }
  return (
    <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
      <div role="tablist" aria-label="Skill areas" aria-orientation="vertical" onKeyDown={key} className="grid content-start">
        {skillGroups.map((g, i) => (
          <button key={g.id} ref={(el) => { tabs.current[i] = el }} type="button" role="tab" id={`tab-${g.id}`} aria-controls={`panel-${g.id}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)}
            className="display border-b border-line py-3 text-left text-[clamp(1.3rem,1.1rem+0.9vw,1.85rem)] leading-tight text-muted transition-[color,padding] duration-500 ease-calm hover:text-ink aria-selected:pl-4 aria-selected:text-accent">{g.name}</button>
        ))}
      </div>
      {skillGroups.map((g, i) => (
        <div key={g.id} role="tabpanel" id={`panel-${g.id}`} aria-labelledby={`tab-${g.id}`} hidden={i !== on} className="rise rounded-2xl border border-line bg-surface p-7 sm:p-10">
          <p className="display text-2xl leading-snug sm:text-3xl">{g.line}</p>
          <ul className="mt-7 grid gap-x-8 gap-y-2 sm:grid-cols-2">{g.skills.map((s) => <li key={s} className="border-t border-line pt-2">{s}</li>)}</ul>
          <p className="mt-8 text-muted">Used in{' '}{g.proof.map((p, n) => <span key={p.href}>{n > 0 && ' and '}<Link href={p.href} className="link text-ink">{p.label}</Link></span>)}.</p>
        </div>
      ))}
    </div>
  )
}
