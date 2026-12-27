import type { Metadata } from 'next'
import { Reviews } from '@/components/os/reviews'
import { consistency, pace, progressOf, weekSummary } from '@/lib/os/calc'
import { addDays, daysBetween, quarterBounds, quarterOf, weekEnding } from '@/lib/os/dates'
import { countTasksDone, getGoals, getHabits, getReviews, getShell } from '@/server/queries'

export const metadata: Metadata = { title: 'Reviews' }
export default async function Page({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const kind = (await searchParams).kind === 'quarter' ? 'quarter' : 'week'
  const { today, quarter: q, settings } = await getShell()
  const end = kind === 'week' ? weekEnding(today) : q.upcoming ? quarterBounds(quarterOf(today).year, quarterOf(today).quarter).end : q.end
  const from = kind === 'week' ? addDays(end, -6) : quarterBounds(quarterOf(end).year, quarterOf(end).quarter).start
  const [reviews, { habits, byHabit }, goals, done] = await Promise.all([getReviews(kind), getHabits(addDays(from, -7), today), getGoals(q.year, q.quarter), countTasksDone(from, today, settings.timeZone)])
  const paced = goals.map((g) => ({ title: g.title, pace: pace(progressOf(g), q.elapsed) }))
  const facts = {
    summary: weekSummary({ habits, byHabit, weekEnd: kind === 'week' ? end : today, tasksDone: done, goals, elapsed: q.elapsed }),
    habits: habits.map((h) => ({ name: h.name, ...consistency([h], byHabit, from, today < end ? today : end) })).filter((h) => h.reported),
    ahead: paced.filter((g) => g.pace === 'ahead').map((g) => g.title), behind: paced.filter((g) => g.pace === 'behind').map((g) => g.title), daysIn: daysBetween(from, today) + 1,
  }
  return <Reviews key={kind} kind={kind} end={end} from={from} reviews={reviews} facts={facts} metrics={kind === 'week' ? settings.weeklyMetrics : []} />
}
