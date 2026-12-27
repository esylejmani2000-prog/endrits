export type Interactive = 'balance' | 'approval' | 'payroll' | 'interviews'
export interface Case {
  slug: string; name: string; title: string; summary: string
  status: string; role: string; period: string; tools: string[]
  /** Parameters of the project's engraved pattern: [petals, inner, loops]. */
  pattern: [number, number, number]
  problem: string[]
  interactive: Interactive
  interactiveIntro: string
  solution: { title: string; text: string }[]
  process: { title: string; text: string }[]
  shots?: string[]
  outcome: string[]
  lessons: string[]
  /** Facts still needed. Listed for the owner in the dashboard; never shown to visitors. */
  missing?: string[]
}
