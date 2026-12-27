import type { Metadata } from 'next'
import { Settings } from '@/components/os/settings'
import { cases } from '@/content/work'
import { emailConfigured } from '@/server/email'
import { getMessages, getPillars, getShell } from '@/server/queries'
import { getSite } from '@/server/site'

export const metadata: Metadata = { title: 'Settings' }
export default async function Page() {
  const [shell, pillars, messages, site] = await Promise.all([getShell(), getPillars(), getMessages(), getSite()])
  return <Settings settings={shell.settings} sync={shell.sync} pillars={pillars} messages={messages} site={site} email={emailConfigured()} robot={process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? null}
    missing={cases.filter((c) => c.missing?.length).map((c) => ({ name: c.name, items: c.missing! }))} />
}
