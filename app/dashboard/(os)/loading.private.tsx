export default function Loading() {
  return <div role="status" className="grid gap-5 py-2"><span className="sr-only">Loading</span>{['h-12 w-64', 'h-56', 'h-40'].map((c) => <div key={c} className={`animate-pulse rounded-xl bg-surface ${c}`} />)}</div>
}
