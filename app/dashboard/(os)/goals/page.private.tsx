import type { Metadata } from 'next'
import { Goals } from '@/components/os/goals'
import { getGoalDetails, getGoals, getPillars, getShell } from '@/server/queries'

export const metadata: Metadata = { title: 'Quarterly goals' }
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; archived?: string }> }) {
  const p = await searchParams
  const { quarter: now, today } = await getShell()
  const quarter = [1, 2, 3, 4].includes(Number(p.q)) ? Number(p.q) : now.quarter
  const archived = p.archived === '1'
  const goals = await getGoals(now.year, quarter, archived)
  const [details, pillars] = await Promise.all([getGoalDetails(goals.map((g) => g.id)), getPillars()])
  return <Goals key={`${quarter}${archived}`} goals={goals} {...details} pillars={pillars} year={now.year} quarter={quarter} elapsed={quarter === now.quarter ? now.elapsed : 0} today={today} archived={archived} status={p.status ?? 'all'} />
}
