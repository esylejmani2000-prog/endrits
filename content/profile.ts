export interface Role {
  title: string; org: string; place: string; period: string; summary: string
  did: string[]; results: { value: string; label: string }[]; tools: string[]; href?: string
}
export const roles: Role[] = [
  {
    title: 'Director of Innovation & Business Operations', org: 'Horizon Leadership Academy', place: 'Houston, Texas', period: '2023 to now',
    summary: 'Built the operating backbone of a new private K–12 school and run it day to day.',
    did: [
      'Set up finance, HR, purchasing, admissions, financial aid, tuition collection and payroll for a school opening its doors.',
      'Designed 12+ automated workflows and trained the staff who use them.',
      'Administer the state’s education savings account program for the school, including reconciliation.',
      'Built the documentation system behind three accreditations, including Cognia.',
    ],
    results: [{ value: '~70%', label: 'less manual processing' }, { value: '$650K to $1.9M', label: 'school revenue over three years' }, { value: '+80%', label: 'enrollment in two years' }],
    tools: ['Google Apps Script', 'Sheets', 'Forms', 'Dashboards', 'Budgeting', 'Payroll'], href: '/work/school-operations/',
  },
  {
    title: 'Founder', org: 'SeedPay', place: 'Houston, Texas', period: '2024 to now',
    summary: 'A financial technology platform for schools, currently in development.',
    did: ['Define the product, its workflows and its money rules.', 'Build and test the prototype with fictional schools and families.', 'Spoke with 15+ school administrators about how they handle tuition, aid and donations.'],
    results: [{ value: '2027', label: 'planned first launch' }],
    tools: ['Product strategy', 'TypeScript', 'Next.js', 'Postgres', 'Figma'], href: '/work/seedpay/',
  },
  {
    title: 'Co-founder & Product Lead', org: 'AI math learning product, Masason Foundation', place: 'Tokyo and San Francisco', period: '2022 to 2023',
    summary: 'Took an AI-powered math concept from interviews to a tested prototype.',
    did: ['Led product work with five engineers and two researchers.', 'Ran 50+ user interviews and turned them into priorities.', 'Presented progress to foundation stakeholders.'],
    results: [{ value: '50+', label: 'user interviews' }, { value: '8', label: 'prototype releases in 10 months' }],
    tools: ['User research', 'Prototyping', 'Agile planning', 'AI'], href: '/work/math-app/',
  },
  {
    title: 'Lead Payroll & Automation Coordinator', org: 'Minerva Project', place: 'San Francisco', period: '2019 to 2023',
    summary: 'Ran student payroll and rebuilt its manual steps as scripts.',
    did: ['Coordinated payroll and onboarding for 500+ employees.', 'Replaced a manual report, due every two weeks, with an automated one.', 'Led the student payroll team.'],
    results: [{ value: '500+', label: 'employees supported' }, { value: '70%+', label: 'efficiency gain' }],
    tools: ['Google Apps Script', 'Paycom', 'Bookkeeping', 'Compliance'], href: '/work/payroll-automation/',
  },
]
export const earlier = [
  { what: 'Research mentee', where: 'Google Computer Science Research Mentorship Program', when: '2021' },
  { what: 'Product and data research intern', where: 'Expatrio, Berlin', when: '2022' },
  { what: 'Admissions product intern', where: 'Zayed University, Abu Dhabi', when: '2021' },
  { what: 'Product marketing intern', where: 'The Bridge International, Seoul', when: '2021' },
  { what: 'Product design intern', where: 'teethlovers, Berlin', when: '2020' },
  { what: 'User experience intern', where: 'Gensler, San Francisco', when: '2019 to 2020' },
]
export const education = [
  { school: 'Minerva University', degree: 'B.S. in Computational Sciences and B.S. in Business', detail: 'Concentrations in computer science and artificial intelligence, and brand management. 3.90 GPA.', when: '2019 to 2023' },
  { school: 'Gjimnazi Hasan Nahi, Pristina', degree: 'High school diploma, natural sciences', detail: 'Research assistant at the University of Prishtina.', when: '2016 to 2019' },
]
export const languages = 'Albanian (native), English and Turkish (full professional), Spanish and Arabic (elementary)'

export interface SkillGroup { id: string; name: string; line: string; skills: string[]; proof: { label: string; href: string }[] }
const work = { seedpay: { label: 'SeedPay', href: '/work/seedpay/' }, math: { label: 'SAT Math App', href: '/work/math-app/' }, school: { label: 'School procurement automation', href: '/work/school-operations/' }, payroll: { label: 'HR and payroll automation', href: '/work/payroll-automation/' } }
export const skillGroups: SkillGroup[] = [
  { id: 'product', name: 'Product management and strategy', line: 'Deciding what to build, in what order, and what to leave out.', skills: ['Product discovery', 'Roadmaps', 'Prioritization', 'User interviews', 'Specifications', 'Launch planning'], proof: [work.seedpay, work.math] },
  { id: 'software', name: 'Software development and AI', line: 'Enough engineering to build the first version and talk straight with the team building the next.', skills: ['Python', 'SQL', 'TypeScript', 'Google Apps Script', 'API design', 'AI integration'], proof: [work.seedpay, work.payroll] },
  { id: 'finance', name: 'Business operations and finance', line: 'Running the numbers a school closes its books on.', skills: ['Budgeting', 'Payroll', 'Tuition and financial aid', 'Reconciliation', 'Vendor management', 'Accreditation'], proof: [work.school, work.payroll] },
  { id: 'design', name: 'UX and product design', line: 'Making the right action the obvious one.', skills: ['Figma', 'Prototyping', 'User journeys', 'User research', 'Design systems', 'Inclusive design'], proof: [work.seedpay, work.math] },
  { id: 'automation', name: 'Automation and analytics', line: 'Finding the step nobody should be doing by hand.', skills: ['Workflow automation', 'Dashboards', 'Document generation', 'A/B testing', 'Reporting', 'Data analysis'], proof: [work.school, work.payroll] },
  { id: 'leadership', name: 'Leadership and entrepreneurship', line: 'Starting things, then helping other people run them.', skills: ['Team leadership', 'Stakeholder management', 'Staff training', 'Onboarding', 'Founding', 'Accreditation projects'], proof: [work.school, work.math] },
]
export const awards = [
  { title: 'Presidential Medal', where: 'Awarded by the President of Kosovo, for work in international education' },
  { title: 'Gold medal, National Chemistry Olympiad', where: 'Pristina, Kosovo' },
  { title: 'Grand Award and gold medal, MacPro Genius', where: 'National science olympiad, Kosovo' },
  { title: 'Silver medal, GENIUS Olympiad 2018', where: 'International, Oswego, New York' },
  { title: 'Silver medal, Golden Climate Olympiad', where: 'International, Nairobi, Kenya' },
]
