import type { Case } from './types'

// Sources: résumé, Operational Systems Portfolio (May 2026), SeedPay build plan and prototype,
// LinkedIn profile, and figures confirmed by Endrit. Nothing confidential is used.
export const cases: Case[] = [
  {
    slug: 'seedpay', name: 'SeedPay', title: 'One place for a school’s money',
    summary: 'Tuition and fees, financial aid and donations, managed together for school staff and families.',
    status: 'In development. First launch planned for 2027.', role: 'Founder. I define the product and build the prototype.', period: '2024 to now',
    tools: ['Next.js', 'TypeScript', 'Postgres', 'Figma'], pattern: [12, 0.42, 5],
    problem: [
      'A private school’s tuition rarely comes from one source. One family’s bill can combine private payments, a school award and state education savings funds. Donations arrive on a separate track.',
      'At the school where I work, each source used to be tracked by hand, and working out what had arrived against what was owed took days every month. Conversations with more than 15 administrators pointed to the same pattern elsewhere.',
    ],
    interactive: 'balance',
    interactiveIntro: 'The hardest screen is the one that tells a family what they owe. Move the sliders to see the rule at the heart of the product: money that is expected is never shown as money that has arrived.',
    solution: [
      { title: 'Four kinds of money, kept apart', text: 'School aid, expected state funding, funding actually received and private payments are recorded separately, so a plan is never mistaken for cash.' },
      { title: 'One award, one credit', text: 'Accepting financial aid posts exactly one credit to a bill, even if someone taps twice.' },
      { title: 'History that can’t be erased', text: 'Corrections are recorded as reversals. An appeal keeps the original decision.' },
    ],
    process: [
      { title: 'Start from the job', text: 'I had run these workflows myself, so the first specification was a list of the mistakes they invite.' },
      { title: 'Order by dependency', text: 'Financial aid comes first, because billing depends on it. Fees follow, then donations.' },
      { title: 'Decide the cuts early', text: 'If time runs short, extra form fields go. Access tests and money checks don’t.' },
    ],
    shots: ['seedpay-parent-bill', 'seedpay-aid-status', 'seedpay-admin-queue', 'seedpay-giving'],
    outcome: ['There is a working prototype of billing, aid and giving, with automated tests for the money rules. It runs on fictional data only.', 'SeedPay has not launched and has no school customers yet.'],
    lessons: ['Writing down what the product will refuse to do turned out to be as useful as listing its features.', 'An integration I can’t confirm doesn’t belong in the plan. Staff-verified records come first.'],
  },
  {
    slug: 'math-app', name: 'SAT Math App', title: 'Math practice that fits the student',
    summary: 'An AI-powered concept for practising SAT math in a way that adapts to each student.',
    status: 'Prototype, concluded in 2023.', role: 'Co-founder and product lead, with five engineers and two researchers.', period: '2022 to 2023',
    tools: ['User research', 'Prototyping', 'AI', 'Agile planning'], pattern: [7, 0.58, 3],
    problem: ['Students learn math at different speeds, but most practice material gives everyone the same next question. We set out to find where existing K–12 material left students behind, and whether AI could make practice personal.'],
    interactive: 'interviews',
    interactiveIntro: 'Each release followed the same loop. Step through it to see how an interview became a decision.',
    solution: [
      { title: 'Practice that adapts', text: 'The next question depends on how a student handled the last one, not on a fixed worksheet.' },
      { title: 'Built around real gaps', text: 'User interviews and market research decided which gaps in existing material to work on.' },
      { title: 'A reason to come back', text: 'I designed reward ideas aimed at bringing students back to practise.' },
    ],
    process: [
      { title: 'Listen first', text: 'We held more than 50 user interviews before and between releases.' },
      { title: 'Ship small', text: 'Eight prototype releases in ten months, planned in weekly sprints.' },
      { title: 'Report back', text: 'I presented the roadmap and what we had learned to stakeholders at the foundation.' },
    ],
    outcome: ['The project reached a tested prototype. It did not become a commercial product.'],
    lessons: [],
    missing: ['Screens or prototype images', 'Confirm the audience: earlier documents describe K–12 and middle-school math, the current brief says SAT', 'What you learned from it, in your own words'],
  },
  {
    slug: 'school-operations', name: 'School procurement automation', title: 'From email thread to approved, in one place',
    summary: 'A purchase approval workflow that replaced paper forms and email chains at a new K–12 school.',
    status: 'In use at the school.', role: 'I designed and built the system, then trained staff to use it.', period: '2023 to now',
    tools: ['Google Apps Script', 'Forms', 'Sheets', 'Gmail'], pattern: [9, 0.35, 4],
    problem: [
      'A purchase request used to be an email, a printed form and a follow-up conversation. Requests stalled because nobody could see where they were, and approvers couldn’t see the budget they were spending from.',
      'The school had no money for enterprise software, but it already paid for Google Workspace.',
    ],
    interactive: 'approval',
    interactiveIntro: 'Follow one purchase request through the system.',
    solution: [
      { title: 'One front door', text: 'Every request starts with the same short form.' },
      { title: 'The budget beside the decision', text: 'Approvers see what is left before they say yes.' },
      { title: 'Paperwork that writes itself', text: 'Documents are generated from the record and filed where they belong.' },
    ],
    process: [
      { title: 'Find the stall', text: 'Approvals stopped because nobody could see where a request was. Visibility became the first requirement.' },
      { title: 'Build on what exists', text: 'Forms collect, Sheets keep the record and scripts move things along.' },
      { title: 'Teach it', text: 'Each workflow came with instructions and training, so it survives staff changes.' },
    ],
    outcome: ['Across the 12+ workflows I built this way, manual processing fell by about 70%.', 'Every request now has a visible status and an approval history, at no added licence cost.'],
    lessons: ['Showing people where a request stands does as much as speeding up any single step.', 'A process has to be documented and teachable, or it leaves with whoever set it up.'],
    missing: ['A public-safe screenshot of the request form'],
  },
  {
    slug: 'payroll-automation', name: 'HR and payroll automation', title: 'Paying 500 people without retyping anything',
    summary: 'Scripts and clear documentation that took the manual work out of payroll reporting and onboarding.',
    status: 'Completed.', role: 'Lead payroll and automation coordinator, leading the student payroll team.', period: '2019 to 2023',
    tools: ['Google Apps Script', 'Paycom', 'Sheets'], pattern: [16, 0.5, 6],
    problem: ['Payroll and onboarding for more than 500 people ran through manual steps every two weeks. Each one was a chance for an error in someone’s pay.'],
    interactive: 'payroll',
    interactiveIntro: 'Compare a pay period before and after the reporting was automated.',
    solution: [
      { title: 'A report that builds itself', text: 'A script replaced the performance report that had been assembled by hand every two weeks.' },
      { title: 'Onboarding with a script to follow', text: 'New hires got one clear set of steps for the payroll system.' },
      { title: 'Checks before sending', text: 'Tax forms and offer letters passed a quality check before going out.' },
    ],
    process: [
      { title: 'Map the manual steps', text: 'Reporting, onboarding and document handling were each broken into steps.' },
      { title: 'Automate the repeats', text: 'Work repeated every two weeks was the first to become a script.' },
      { title: 'Hand it over', text: 'I led the student team and set the roadmap for payroll upgrades.' },
    ],
    outcome: ['The automated work became more than 70% more efficient, across a workforce of 500+.'],
    lessons: [],
    missing: ['What you learned from it, in your own words'],
  },
]
export const caseBySlug = (slug: string) => cases.find((c) => c.slug === slug)
export type { Case }
