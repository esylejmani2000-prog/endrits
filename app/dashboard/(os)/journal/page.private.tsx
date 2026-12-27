import type { Metadata } from 'next'
import { Journal } from '@/components/os/journal'
import { getJournal, getShell } from '@/server/queries'

export const metadata: Metadata = { title: 'Journal' }
export default async function Page() {
  const [entries, { today }] = await Promise.all([getJournal(), getShell()])
  return <Journal entries={entries} today={today} />
}
