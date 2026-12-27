import 'server-only'
import { importPKCS8, SignJWT } from 'jose'
import { a1, type CellWrite, type Grid } from '@/lib/os/sheet-map'

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets'
export const sheetsConfigured = () => Boolean(process.env.GOOGLE_SHEET_ID && process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_SERVICE_ACCOUNT_KEY)

/** An error whose message tells the owner what to do and carries no secrets. */
export class SheetError extends Error {}

let cached: { token: string; until: number } | null = null

async function token() {
  if (cached && cached.until > Date.now()) return cached.token
  let key
  try {
    key = await importPKCS8(process.env.GOOGLE_SERVICE_ACCOUNT_KEY!.replace(/\\n/g, '\n'), 'RS256')
  } catch {
    throw new SheetError('GOOGLE_SERVICE_ACCOUNT_KEY is not a valid private key. Paste the whole private_key value, including the BEGIN and END lines.')
  }
  const assertion = await new SignJWT({ scope: SCOPE })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(key)
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    cache: 'no-store',
  })
  if (!res.ok) throw new SheetError('Google rejected the service account. Check GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_KEY belong together.')
  const data = (await res.json()) as { access_token: string; expires_in: number }
  cached = { token: data.access_token, until: Date.now() + (data.expires_in - 60) * 1000 }
  return cached.token
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(process.env.GOOGLE_SHEET_ID!)}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
  })
  if (res.ok) return res.json() as Promise<T>
  if (res.status === 403) throw new SheetError(`The sheet is not shared with ${process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL}. Open the sheet, choose Share, and add that address as an Editor. Also check the Google Sheets API is enabled.`)
  if (res.status === 404) throw new SheetError('No spreadsheet has that ID. Copy GOOGLE_SHEET_ID from the sheet’s address, between /d/ and /edit.')
  if (res.status === 429) throw new SheetError('Google is limiting requests. Wait a minute and sync again.')
  if (res.status === 400) throw new SheetError('A tab was renamed or removed. The sync needs: Q1 Goals to Q4 Goals, Daily Check-in, Weekly Review and Finance.')
  throw new SheetError(`Google Sheets returned an error (${res.status}). Try again in a few minutes.`)
}

export async function readTabs(tabs: string[], mode: 'UNFORMATTED_VALUE' | 'FORMULA'): Promise<Record<string, Grid>> {
  const q = new URLSearchParams({ valueRenderOption: mode, dateTimeRenderOption: 'SERIAL_NUMBER', majorDimension: 'ROWS' })
  for (const t of tabs) q.append('ranges', `'${t}'`)
  const data = await call<{ valueRanges: { values?: Grid }[] }>(`/values:batchGet?${q}`)
  return Object.fromEntries(tabs.map((t, i) => [t, data.valueRanges[i]?.values ?? []]))
}

/** RAW, so text that starts with "=" is stored as text and never becomes a formula. */
export async function writeCells(writes: CellWrite[]) {
  if (!writes.length) return
  await call('/values:batchUpdate', {
    method: 'POST',
    body: JSON.stringify({ valueInputOption: 'RAW', data: writes.map((w) => ({ range: a1(w), values: [[w.value]] })) }),
  })
}
