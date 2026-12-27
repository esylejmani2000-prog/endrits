import type { Metadata } from 'next'
import { Records } from '@/components/os/records'
import { Head } from '@/components/os/ui'
import { getRecords, getShell } from '@/server/queries'

export const metadata: Metadata = { title: 'SeedPay' }
export default async function Page() {
  const [items, { settings, today }] = await Promise.all([getRecords(['feature', 'school', 'revenue']), getShell()])
  return <><Head title="SeedPay" /><Records kinds={['feature', 'school', 'revenue']} items={items} gates={settings.gates} today={today} /></>
}
