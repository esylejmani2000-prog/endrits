import type { Metadata } from 'next'
import { Habits } from '@/components/os/habits'
import { addDays, isDay, weekEnding } from '@/lib/os/dates'
import { getDayNote, getHabits, getShell } from '@/server/queries'

export const metadata: Metadata = { title: 'Daily habits' }
export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { day: d } = await searchParams
  const { today, settings } = await getShell()
  const day = isDay(d) && d <= today ? d : today
  const from = addDays(weekEnding(today), -7 * 20 + 1)
  const [data, note] = await Promise.all([getHabits(day < from ? day : from, today), getDayNote(day)])
  return <Habits {...data} note={note} day={day} today={today} from={from} gates={settings.gates} />
}
