import type { Metadata } from 'next'
import { WorkList } from '@/components/site/work-list'

export const metadata: Metadata = { title: 'Projects', description: 'Four case studies: SeedPay, an SAT math app, school procurement automation, and HR and payroll automation.', alternates: { canonical: '/work/' } }
export default function Page() {
  return (
    <div className="wrap pb-28 pt-36 lg:pt-44">
      <h1 className="text-[clamp(2.6rem,1.8rem+3.8vw,5rem)]">Projects</h1>
      <p className="mt-6 max-w-[36rem] text-lg text-muted lg:text-xl">Each one has something to try, and says plainly what is finished and what isn’t.</p>
      <WorkList level={2} />
    </div>
  )
}
