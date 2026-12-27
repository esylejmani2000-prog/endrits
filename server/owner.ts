/** Fails closed: an empty or missing OWNER_EMAILS matches nobody. */
export function isOwnerEmail(email: string | null | undefined, list = process.env.OWNER_EMAILS) {
  if (!email) return false
  const allowed = (list ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
  return allowed.includes(email.trim().toLowerCase())
}
