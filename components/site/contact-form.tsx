'use client'

import { useState, type FormEvent } from 'react'

type State = { status: 'idle' | 'sending' | 'sent' | 'opened' } | { status: 'error'; message: string; field?: string }
// The GitHub Pages build has no server, so the form hands the message to the visitor's email app.
const viaEmail = Boolean(process.env.NEXT_PUBLIC_STATIC)

export function ContactForm({ email }: { email: string }) {
  const [state, setState] = useState<State>({ status: 'idle' })
  const bad = (f: string) => (state.status === 'error' && state.field === f ? { 'aria-invalid': true, 'aria-describedby': 'form-error' } : {})

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    if (viaEmail) {
      location.href = `mailto:${email}?subject=${encodeURIComponent(`Message from ${data.name}`)}&body=${encodeURIComponent(`${data.message}\n\n${data.name}\n${data.email}`)}`
      return setState({ status: 'opened' })
    }
    setState({ status: 'sending' })
    try {
      const res = await fetch('/api/contact/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const out = (await res.json()) as { error?: string; field?: string }
      if (!res.ok) {
        setState({ status: 'error', message: out.error ?? 'That didn’t send.', field: out.field })
        if (out.field) (form.elements.namedItem(out.field) as HTMLElement | null)?.focus()
        return
      }
      form.reset()
      setState({ status: 'sent' })
    } catch {
      setState({ status: 'error', message: `That didn’t send. Check your connection, or write to ${email}.` })
    }
  }

  return (
    <form onSubmit={submit} className="glass grid gap-5 rounded-2xl p-6 sm:p-9">
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Name</label><input className="field" id="name" name="name" autoComplete="name" required maxLength={120} {...bad('name')} /></div>
        <div><label className="label" htmlFor="email">Email</label><input className="field" id="email" name="email" type="email" autoComplete="email" required maxLength={200} {...bad('email')} /></div>
      </div>
      <div><label className="label" htmlFor="message">Message</label><textarea className="field min-h-40" id="message" name="message" required minLength={10} maxLength={4000} {...bad('message')} /></div>
      <div className="absolute -left-[999rem]" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className="btn btn-primary" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending…' : viaEmail ? 'Open in email' : 'Send message'}</button>
        <p role="status" id="form-error" className={state.status === 'error' ? 'text-bad' : 'text-muted'}>
          {state.status === 'sent' && 'Message sent. I’ll reply by email.'}
          {state.status === 'opened' && 'Your email app should be open with the message ready to send.'}
          {state.status === 'error' && state.message}
          {state.status === 'idle' && viaEmail && 'Your email app will open with this message.'}
        </p>
      </div>
    </form>
  )
}
