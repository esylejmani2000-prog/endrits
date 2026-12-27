import type { Metadata } from 'next'
import { Finance } from '@/components/os/finance'
import { getFinance, getShell } from '@/server/queries'

export const metadata: Metadata = { title: 'Finance' }
export default async function Page() {
  const { today } = await getShell()
  return <Finance months={await getFinance()} today={today} />
}
