'use client'

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, useTransition, type ReactNode } from 'react'
import type { Result } from '@/server/actions'
import { Icon } from '../icons'

const Toast = createContext<(t: { text: string; bad?: boolean }) => void>(() => {})
export function ToastProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<{ text: string; bad?: boolean; n: number } | null>(null)
  const show = useCallback((x: { text: string; bad?: boolean }) => setT({ ...x, n: Date.now() }), [])
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), t.bad ? 9000 : 3500); return () => clearTimeout(id) }, [t])
  return (
    <Toast.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-[70] grid justify-items-center lg:bottom-6">
        {t && <p key={t.n} className={`rise max-w-lg rounded-lg border px-4 py-3 font-semibold shadow-xl ${t.bad ? 'border-bad bg-raised text-bad' : 'border-line bg-ink text-bg'}`}>{t.text}</p>}
      </div>
    </Toast.Provider>
  )
}
export const useToast = () => useContext(Toast)

/** Runs a server action, reports the result and exposes a busy flag. Resolves true on success. */
export function useAction() {
  const [busy, start] = useTransition()
  const toast = useToast()
  const [error, setError] = useState('')
  const run = useCallback((job: () => Promise<Result>, quiet = false) => new Promise<boolean>((done) => {
    setError('')
    start(async () => {
      const r = await job().catch((): Result => ({ ok: false, error: 'That didn’t save. Check your connection and try again.' }))
      if (!r.ok) { setError(r.error); toast({ text: r.error, bad: true }) } else if (r.message && !quiet) toast({ text: r.message })
      done(r.ok)
    })
  }), [toast])
  return { busy, run, error }
}

export function Dialog({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onPointerDown={(e) => { if (e.target === ref.current) ref.current.close() }}
      className={`m-auto max-h-[92dvh] w-[min(calc(100vw-1.5rem),var(--w))] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/60 ${wide ? '[--w:58rem]' : '[--w:36rem]'}`}>
      {open && <div className="p-5 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4"><h2 id={id} className="text-2xl sm:text-3xl">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-wash"><Icon name="close" /></button></div>
        {children}
      </div>}
    </dialog>
  )
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: (p: { id: string; 'aria-describedby'?: string }) => ReactNode; className?: string }) {
  const id = useId()
  return <div className={className}><label className="label" htmlFor={id}>{label}</label>{children({ id, ...(hint ? { 'aria-describedby': `${id}-h` } : {}) })}{hint && <p id={`${id}-h`} className="mt-1 text-[0.95rem] text-muted">{hint}</p>}</div>
}

/** A number box where empty means "not reported". */
export function NumberInput({ value, onChange, ...p }: { value: number | null | undefined; onChange: (n: number | null) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>) {
  const [raw, setRaw] = useState(value?.toString() ?? '')
  const [seen, setSeen] = useState(value)
  if (value !== seen) { setSeen(value); if (Number(raw) !== value || raw === '') setRaw(value?.toString() ?? '') }
  return <input {...p} type="number" inputMode="decimal" step="any" className={`field tabular-nums ${p.className ?? ''}`} value={raw} onChange={(e) => { const t = e.target.value; const n = t === '' ? null : Number(t); setRaw(t); setSeen(n); onChange(n) }} />
}

export function Head({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="text-[clamp(2rem,1.6rem+1.4vw,2.9rem)]">{title}</h1><div className="flex flex-wrap items-center gap-2">{children}</div></div>
}
export function Panel({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-surface p-5 sm:p-7 ${className}`}>{title && <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">{title}</h2>{action}</div>}{children}</section>
}
export function Bar({ value, label }: { value: number | null; label: string }) {
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value === null ? undefined : Math.round(value * 100)} aria-valuetext={value === null ? 'Not reported' : undefined} className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full origin-left rounded-full bg-accent transition-transform duration-1000 ease-calm" style={{ transform: `scaleX(${value ?? 0})` }} /></div>
}
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="grid justify-items-start gap-4 rounded-xl border border-dashed border-strong p-6"><p className="text-muted">{children}</p>{action}</div>
}
export function Tabs<T extends string | number>({ label, items, value, onChange }: { label: string; items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg border border-line p-1">{items.map((i) => <button key={i.id} type="button" aria-pressed={i.id === value} onClick={() => onChange(i.id)} className="min-h-10 whitespace-nowrap rounded-md px-4 font-semibold text-muted transition-colors hover:text-ink aria-pressed:bg-wash aria-pressed:text-accent">{i.label}</button>)}</div>
}
/** Two clicks to delete, in place, without a browser pop-up. */
export function DeleteButton({ onDelete, label = 'Delete', busy }: { onDelete: () => void; label?: string; busy?: boolean }) {
  const [sure, setSure] = useState(false)
  return sure
    ? <span className="inline-flex items-center gap-2"><button type="button" disabled={busy} className="btn btn-small border-bad text-bad" onClick={onDelete}>Yes, {label.toLowerCase()}</button><button type="button" className="btn btn-small" onClick={() => setSure(false)}>Keep</button></span>
    : <button type="button" className="btn btn-small text-muted hover:text-bad" onClick={() => setSure(true)}>{label}</button>
}
