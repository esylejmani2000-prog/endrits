import type { Metadata } from 'next'
import { Contact } from '@/components/site/contact'
import { getSite } from '@/server/site'

export const metadata: Metadata = { title: 'Contact', description: 'Write to Endrit Sylejmani by form, email or LinkedIn.', alternates: { canonical: '/contact/' } }
export default async function Page() {
  return <Contact site={await getSite()} level={1} />
}
