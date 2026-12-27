import { getToken } from 'next-auth/jwt'
import { NextResponse, type NextRequest } from 'next/server'
import { isOwnerEmail } from '@/server/owner'

/**
 * First of three checks: turns strangers away before a private page starts to render.
 * The layout and every query check again, so nothing depends on this one alone.
 * Actions (POST) go through, so an expired session gets a clear message from ownerAction().
 */
export async function proxy(req: NextRequest) {
  if (req.method === 'POST' || req.nextUrl.pathname.startsWith('/dashboard/sign-in')) return NextResponse.next()
  const token = process.env.NEXTAUTH_SECRET ? await getToken({ req, secret: process.env.NEXTAUTH_SECRET }) : null
  if (isOwnerEmail(token?.email)) return NextResponse.next()
  const to = req.nextUrl.clone()
  to.pathname = '/dashboard/sign-in/'
  to.search = ''
  return NextResponse.redirect(to)
}
export const config = { matcher: ['/dashboard/:path*'] }
