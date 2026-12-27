'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="grid justify-items-start gap-4 py-16">
      <h1 className="text-3xl">This page couldn’t load</h1>
      <p className="text-muted">Your records are safe. The database may be waking up, so try again in a moment.</p>
      <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
    </div>
  )
}
