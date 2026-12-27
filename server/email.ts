import 'server-only'

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.OWNER_EMAILS)

/** Sends to the owner only. Never put private dashboard content in here: email is not private enough. */
export async function emailOwner(subject: string, text: string, replyTo?: string) {
  if (!emailConfigured()) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: process.env.OWNER_EMAILS!.split(',')[0].trim(), subject, text, reply_to: replyTo }),
    cache: 'no-store',
  })
  return res.ok
}
