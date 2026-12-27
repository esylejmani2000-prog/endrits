export const GATE_STATES = ['Not assessed', 'Pending counsel', 'Authorized', 'Restricted', 'Not applicable'] as const
export type GateState = (typeof GATE_STATES)[number]

export interface OsSettings {
  timeZone: string
  mode: 'sample' | 'live'
  /** Work that depends on legal authorization stays locked until its gate says so. */
  gates: { business: GateState; employment: GateState }
  reminders: { cadence: 'off' | 'daily' | 'weekly'; weekday: number }
  /** Headings of the numeric columns in the weekly tab, learned at sync time. */
  weeklyMetrics: string[]
}
export const DEFAULT_SETTINGS: OsSettings = {
  timeZone: 'America/Chicago',
  mode: 'sample',
  gates: { business: 'Not assessed', employment: 'Not assessed' },
  reminders: { cadence: 'off', weekday: 0 },
  weeklyMetrics: [],
}
export const gateOpen = (s: GateState) => s === 'Authorized' || s === 'Not applicable'

export type RecordKind = 'application' | 'course' | 'prep' | 'feature' | 'school' | 'revenue'
export interface KindSpec {
  title: string
  one: string
  empty: string
  titleLabel: string
  subtitleLabel: string
  stages: string[]
  done: string[]
  /** Stages, or the whole list when '*', that need a gate to be open. */
  gate?: { which: 'business' | 'employment'; stages: '*' | string[] }
  amountLabel?: string
  targetLabel?: string
  money?: boolean
  dueLabel: string
}
export const KINDS: Record<RecordKind, KindSpec> = {
  application: {
    title: 'Applications', one: 'application', empty: 'No applications yet. Add the first role you want to track.', titleLabel: 'Role', subtitleLabel: 'Company',
    stages: ['Saved', 'Applied', 'Interviewing', 'Offer', 'Accepted', 'Closed'], done: ['Accepted', 'Closed'],
    gate: { which: 'employment', stages: ['Accepted'] }, dueLabel: 'Next step by',
  },
  course: {
    title: 'Courses', one: 'course', empty: 'No courses yet. Add one with its number of units.', titleLabel: 'Course', subtitleLabel: 'Provider',
    stages: ['Planned', 'In progress', 'Completed'], done: ['Completed'], amountLabel: 'Units done', targetLabel: 'Units in total', dueLabel: 'Finish by',
  },
  prep: {
    title: 'Interview preparation', one: 'topic', empty: 'No topics yet. Add the questions or cases you want to practise.', titleLabel: 'Topic', subtitleLabel: 'Type',
    stages: ['To practise', 'Practising', 'Confident'], done: ['Confident'], amountLabel: 'Sessions done', targetLabel: 'Sessions planned', dueLabel: 'Review on',
  },
  feature: {
    title: 'Roadmap', one: 'feature', empty: 'The roadmap is empty. Add the next thing to build.', titleLabel: 'Feature', subtitleLabel: 'Area',
    stages: ['Later', 'Next', 'Now', 'Shipped'], done: ['Shipped'], dueLabel: 'Target date',
  },
  school: {
    title: 'Potential customers', one: 'contact', empty: 'No contacts recorded.', titleLabel: 'Organization', subtitleLabel: 'Contact',
    stages: ['Identified', 'Conversation', 'Demo', 'Decision', 'Customer', 'Closed'], done: ['Customer', 'Closed'],
    gate: { which: 'business', stages: '*' }, dueLabel: 'Follow up on',
  },
  revenue: {
    title: 'Revenue milestones', one: 'milestone', empty: 'No revenue milestones yet.', titleLabel: 'Milestone', subtitleLabel: 'Source',
    stages: ['Planned', 'In progress', 'Reached'], done: ['Reached'], gate: { which: 'business', stages: '*' },
    amountLabel: 'Actual', targetLabel: 'Target', money: true, dueLabel: 'By',
  },
}
/** Returns a reason when this change needs an authorization that has not been confirmed. */
export function gateReason(kind: RecordKind, stage: string, gates: OsSettings['gates']): string | null {
  const g = KINDS[kind].gate
  if (!g || gateOpen(gates[g.which])) return null
  if (g.stages !== '*' && !g.stages.includes(stage)) return null
  return `Locked until ${g.which} authorization is confirmed. Its status is “${gates[g.which]}”; you can update it in Settings.`
}
