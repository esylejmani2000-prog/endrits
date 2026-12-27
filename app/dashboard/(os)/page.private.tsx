import Link from 'next/link'
import { Engraving } from '@/components/engraving'
import { WorthChart } from '@/components/os/charts'
import { TaskList } from '@/components/os/tasks'
import { Bar, Empty, Panel } from '@/components/os/ui'
import { consistency, netWorth, overall, pace, STATUS_LABEL, streak, weekSummary, type Status } from '@/lib/os/calc'
import { addDays, formatDay, weekEnding } from '@/lib/os/dates'
import { amount } from '@/lib/os/format'
import { countTasksDone, getFinance, getGoals, getHabits, getShell, getToday, getUpcoming } from '@/server/queries'

export default async function Overview() {
  const { today, quarter: q, settings } = await getShell()
  const week = weekEnding(today)
  const [goals, { habits, byHabit }, tasks, upcoming, months, done] = await Promise.all([
    getGoals(q.year, q.quarter), getHabits(addDays(today, -120), today), getToday(today, settings.timeZone), getUpcoming(today), getFinance(), countTasksDone(addDays(week, -6), today, settings.timeZone),
  ])
  const all = overall(goals)
  const last7 = consistency(habits, byHabit, addDays(today, -6), today)
  const majors = goals.filter((g) => g.major)
  const streaks = habits.map((h) => ({ ...h, n: streak(h, byHabit[h.id] ?? {}, today) })).sort((a, b) => b.n - a.n).slice(0, 6)
  const worth = months.map((m) => ({ month: m.monthEnd, actual: netWorth(m) })).filter((m) => m.actual !== null).slice(-12)
  const summary = weekSummary({ habits, byHabit, weekEnd: today, tasksDone: done, goals, elapsed: q.elapsed })
  const order: Status[] = ['achieved', 'in-progress', 'blocked', 'deferred', 'not-reported']

  return (
    <div className="grid gap-6">
      <section className="grid items-center gap-8 pb-4 md:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14" aria-labelledby="q">
        <div className="relative mx-auto grid size-68 place-items-center">
          <Engraving pattern={[14, 0.62, 3]} alpha={0.18} className="absolute inset-0 size-full" />
          <Engraving pattern={[14, 0.62, 3]} alpha={0.95} draw amount={all.progress ?? 0} className="absolute inset-0 size-full" />
          <p className="relative text-center"><span className="figure block text-5xl">{all.progress === null ? '–' : `${Math.round(all.progress * 100)}%`}</span><span className="text-[0.95rem] text-muted">of reported goals</span></p>
        </div>
        <div>
          <h1 id="q" className="text-[clamp(2.4rem,1.8rem+2.4vw,4rem)]">Quarter {q.quarter}, {q.year}</h1>
          <p className="mt-2 text-lg text-muted">{q.upcoming ? `Starts in ${q.startsIn} ${q.startsIn === 1 ? 'day' : 'days'}.` : `${q.daysLeft} ${q.daysLeft === 1 ? 'day' : 'days'} left, ${Math.round(q.elapsed * 100)}% of the quarter gone.`} {all.reported} of {all.total} goals have progress reported.</p>
          <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3">{order.map((s) => <li key={s}><Link href={`/dashboard/goals/?status=${s}`} className="group"><span className="figure block text-2xl">{all.counts[s]}</span><span className="text-muted group-hover:text-accent">{STATUS_LABEL[s]}</span></Link></li>)}</ul>
          <p className="mt-6 max-w-[44rem] border-t border-line pt-5">{summary}</p>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Today’s priorities"><TaskList tasks={tasks} today={today} /></Panel>
        <Panel title="Three major outcomes" action={<Link href="/dashboard/goals/" className="link">All goals</Link>}>
          {majors.length ? <ul className="grid gap-6">{majors.map((g) => { const p = pace(g.progress, q.elapsed); return (
            <li key={g.id}><div className="mb-2 flex items-baseline justify-between gap-4"><span className="text-lg leading-snug">{g.title}</span><span className="figure shrink-0">{g.progress === null ? STATUS_LABEL[g.status] : `${Math.round(g.progress * 100)}%`}</span></div><Bar value={g.progress} label={g.title} />
              <p className="mt-2 text-[0.95rem] text-muted">{g.actual !== null && g.target !== null ? `${amount(g.actual, g.unit === '%' || g.unit === '$' ? g.unit : '')} of ${amount(g.target, g.unit)}` : 'Nothing reported yet'}{p && p !== 'on-pace' && `, ${p} of pace`}{p === 'on-pace' && ', on pace'}{g.nextAction && `. Next: ${g.nextAction}`}</p></li>) })}</ul>
            : <Empty action={<Link href="/dashboard/goals/" className="btn btn-line btn-small">Choose them</Link>}>Pick up to three goals this quarter that matter most. The rest support them.</Empty>}
        </Panel>
        <Panel title="Consistency, last 7 days" action={<Link href="/dashboard/habits/" className="link">All habits</Link>}>
          <p className="flex items-baseline gap-3"><span className="figure text-4xl">{last7.score === null ? '–' : `${Math.round(last7.score * 100)}%`}</span><span className="text-muted">{last7.reported ? `${last7.met} of ${last7.reported} reported entries met` : 'Nothing reported yet'}</span></p>
          <p className="mt-1 text-[0.95rem] text-muted">{last7.possible - last7.reported} entries were left unreported and aren’t counted.</p>
          <ul className="mt-5 grid gap-x-8 sm:grid-cols-2">{streaks.map((h) => <li key={h.id} className="flex items-center justify-between border-t border-line py-2.5"><span>{h.name}</span><span className="tabular-nums text-muted"><b className="text-ink">{h.n}</b> in a row</span></li>)}</ul>
        </Panel>
        <Panel title="Net worth" action={<Link href="/dashboard/finance/" className="link">Finance</Link>}>
          {worth.length > 1 ? <><p className="mb-3"><span className="figure text-4xl">{amount(worth.at(-1)!.actual!, '$')}</span><span className="ml-3 text-muted">{formatDay(worth.at(-1)!.month, { month: 'long', year: 'numeric' })}</span></p><WorthChart data={worth} height={190} /></> : <Empty action={<Link href="/dashboard/finance/" className="btn btn-line btn-small">Add a month</Link>}>Record two months of balances to see the trend.</Empty>}
        </Panel>
      </div>
      <Panel title="Upcoming milestones">
        {upcoming.length ? <ol className="grid gap-x-10 md:grid-cols-2">{upcoming.map((m) => <li key={m.id} className="flex gap-5 border-t border-line py-3"><time dateTime={m.due!} className={`w-14 shrink-0 font-semibold ${m.due! < today ? 'text-warn' : 'text-accent'}`}>{formatDay(m.due!)}</time><span>{m.title}{m.due! < today && <span className="text-warn"> (overdue)</span>}{m.goal && <span className="block text-[0.95rem] text-muted">{m.goal}</span>}</span></li>)}</ol>
          : <Empty>No dated milestones ahead. Open a goal to add monthly milestones.</Empty>}
      </Panel>
    </div>
  )
}
