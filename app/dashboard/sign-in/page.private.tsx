import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Engraving } from '@/components/engraving'
import { Symbol } from '@/components/logo'
import { SignIn } from '@/components/os/sign-in'
import { getOwner, missingSetup } from '@/server/auth'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: false } }

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getOwner()) redirect('/dashboard/')
  const { error } = await searchParams
  const missing = missingSetup()
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden p-5">
      <Engraving pattern={[12, 0.3, 6]} alpha={0.4} live draw className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[64rem] -translate-x-1/2 -translate-y-1/2" />
      <div className="glass w-full max-w-sm rounded-2xl p-8 text-center">
        <Symbol className="mx-auto h-16 w-auto" />
        <h1 className="mt-6 text-3xl">Private area</h1>
        {missing.length ? (
          <p className="mt-4 text-muted">This part of the site isn’t set up yet. The setup steps are in the project’s README.</p>
        ) : (
          <>
            <p className="mt-3 text-muted">Only the site owner can sign in here.</p>
            {error && <p role="alert" className="mt-4 text-bad">{error === 'AccessDenied' ? 'That account doesn’t have access.' : 'Sign-in didn’t finish. Please try again.'}</p>}
            <SignIn />
          </>
        )}
        <p className="mt-6"><Link href="/" className="link link-quiet py-1">Back to the site</Link></p>
      </div>
    </main>
  )
}
