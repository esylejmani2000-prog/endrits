import { createHash } from 'node:crypto'
import { and, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { hasDatabase, rawDb } from '@/server/db'
import { emailConfigured, emailOwner } from '@/server/email'
import { contactMessages } from '@/server/schema'

const schema = z.object({
  name: z.string().trim().min(1, 'Add your name.').max(120),
  email: z.email('Enter a valid email address.').max(200),
  message: z.string().trim().min(10, 'Write a little more, at least 10 characters.').max(4000, 'Keep the message under 4,000 characters.'),
  /** Hidden from people; only bots fill it in. */
  website: z.string().max(200).optional(),
})
const fail = (error: string, status: number, field?: string) => Response.json({ error, field }, { status })

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  if (origin && new URL(origin).host !== req.headers.get('host')) return fail('Send this from the contact page.', 403)
  if (Number(req.headers.get('content-length') ?? 0) > 20_000) return fail('That message is too long.', 413)
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return fail(parsed.error.issues[0].message, 400, String(parsed.error.issues[0].path[0] ?? ''))
  if (parsed.data.website) return Response.json({ ok: true })
  if (!hasDatabase() && !emailConfigured()) return fail('The form isn’t connected yet. Please use the email address instead.', 503)

  const { name, email, message } = parsed.data
  let stored = false
  if (hasDatabase()) {
    const db = rawDb()
    const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'
    const sender = createHash('sha256').update(`${process.env.NEXTAUTH_SECRET ?? ''}:${ip}`).digest('hex').slice(0, 32)
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(contactMessages).where(and(eq(contactMessages.sender, sender), gte(contactMessages.createdAt, sql`now() - interval '1 hour'`)))
    if (n >= 5) return fail('That’s several messages in an hour. Please wait a while or email directly.', 429)
    await db.insert(contactMessages).values({ name, email, message, sender })
    stored = true
  }
  const sent = await emailOwner(`Website message from ${name.replace(/[\r\n]/g, ' ')}`, `${message}\n\n${name}\n${email}`, email).catch(() => false)
  return stored || sent ? Response.json({ ok: true }) : fail('That didn’t send. Please use the email address instead.', 502)
}
