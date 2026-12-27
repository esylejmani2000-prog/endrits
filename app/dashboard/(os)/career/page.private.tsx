import type { Metadata } from 'next'
import { Records } from '@/components/os/records'
import { Head } from '@/components/os/ui'
import { getRecords, getShell } from '@/server/queries'

export const metadata: Metadata = { title: 'Career and learning' }
export default async function Page() {
  const [items, { settings, today }] = await Promise.all([getRecords(['application', 'course', 'prep']), getShell()])
  return <><Head title="Career and learning" /><Records kinds={['application', 'prep', 'course']} items={items} gates={settings.gates} today={today} /></>
}
