import Link from 'next/link'
import { Symbol } from '@/components/logo'

export default function NotFound() {
  return (
    <main className="wrap grid min-h-svh content-center justify-items-start gap-6">
      <title>Page not found | Endrit Sylejmani</title>
      <Symbol className="h-20 w-auto" />
      <h1 className="h2">This page doesn’t exist</h1>
      <p className="text-lg text-muted">The link may be old, or the address may have a typo.</p>
      <p className="flex flex-wrap gap-3"><Link href="/" className="btn btn-primary">Go to the home page</Link><Link href="/work/" className="btn btn-line">See my projects</Link></p>
    </main>
  )
}
