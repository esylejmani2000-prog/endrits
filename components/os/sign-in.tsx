'use client'
import { signIn } from 'next-auth/react'
import { useState } from 'react'

export function SignIn() {
  const [busy, setBusy] = useState(false)
  return <button type="button" disabled={busy} onClick={() => { setBusy(true); void signIn('google', { callbackUrl: '/dashboard/' }) }} className="btn btn-primary mt-6 w-full">{busy ? 'Opening Google…' : 'Continue with Google'}</button>
}
