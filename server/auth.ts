import 'server-only'
import type { NextAuthOptions } from 'next-auth'
import { getServerSession } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { redirect } from 'next/navigation'
import { rawDb, hasDatabase } from './db'
import { isOwnerEmail } from './owner'

export const missingSetup = () =>
  (['DATABASE_URL', 'OWNER_EMAILS', 'NEXTAUTH_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] as const).filter((k) => !process.env[k])

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      authorization: { params: { prompt: 'select_account' } },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
  pages: { signIn: '/dashboard/sign-in/', error: '/dashboard/sign-in/' },
  callbacks: {
    // There is no account creation: anyone who is not on the allowlist is refused here.
    signIn({ account, profile }) {
      const verified = (profile as { email_verified?: boolean } | undefined)?.email_verified === true
      return account?.provider === 'google' && verified && isOwnerEmail(profile?.email)
    },
  },
}

/** The signed-in owner, or null. The allowlist is re-read on every call, so removing an email ends its sessions. */
export async function getOwner() {
  if (!process.env.NEXTAUTH_SECRET) return null
  const session = await getServerSession(authOptions)
  return isOwnerEmail(session?.user?.email) ? { email: session!.user!.email! } : null
}

/** For pages: sends anyone else to the sign-in page. */
export async function requireOwner() {
  const owner = await getOwner()
  if (!owner) redirect('/dashboard/sign-in/')
  return owner
}

export class NotAuthorized extends Error {}

/** The only way private code reaches the database. */
export async function ownerDb() {
  if (!(await getOwner())) throw new NotAuthorized('Not authorized')
  if (!hasDatabase()) throw new Error('DATABASE_URL is not set')
  return rawDb()
}
