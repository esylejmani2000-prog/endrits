export interface Chapter {
  id: string
  years: string
  place: string
  title: string
  text: string[]
  photo?: 'medal' | 'graduation'
  link?: { label: string; href: string }
}

// Sources: Endrit's brief, his résumé, LinkedIn profile and official transcript.
export const chapters: Chapter[] = [
  {
    id: 'kosovo', years: '2016', place: 'Pristina, Kosovo', title: 'A chemistry lab, and a way out into the world',
    text: [
      'I grew up in Kosovo, where I took school seriously enough that it started taking me places. In high school I worked with university researchers designing organic compounds for anticancer research, using Python and molecular modelling software.',
      'That work led to national gold in chemistry, two silver medals at international olympiads in Kenya and the United States, and a Presidential Medal.',
    ],
    photo: 'medal',
  },
  {
    id: 'payroll', years: '2019', place: 'San Francisco', title: 'Two degrees, and 500 people to pay',
    text: [
      'I moved to San Francisco for Minerva University and took a job in payroll and HR operations at Minerva Project alongside my classes. Much of it was manual, and all of it had to be right.',
      'So I started automating it. I went on to lead the student payroll team, supporting a workforce of more than 500 people.',
    ],
    link: { label: 'How the payroll automation worked', href: '/work/payroll-automation/' },
  },
  {
    id: 'tokyo', years: '2022', place: 'Tokyo, Japan', title: 'Learning to build for someone else',
    text: [
      'In Tokyo, with the Masason Foundation, I co-founded an AI-powered SAT math concept and led its product work with five engineers and two researchers.',
      'We held more than 50 user interviews and released eight prototypes in ten months. It was my first time taking a product from zero to one.',
    ],
    link: { label: 'The SAT Math App', href: '/work/math-app/' },
  },
  {
    id: 'minerva', years: '2023', place: 'San Francisco', title: 'Graduation, twice over',
    text: ['I graduated from Minerva University with a double major in Computational Sciences and Business and a 3.90 GPA. One half taught me how systems work. The other taught me why they get built, and who pays for them.'],
    photo: 'graduation',
  },
  {
    id: 'houston', years: '2023', place: 'Houston, Texas', title: 'A school with no systems yet',
    text: [
      'Horizon Leadership Academy was brand new. I came in to run business operations and built finance, purchasing, HR and admissions from nothing, mostly with tools the school already owned.',
      'Manual processing fell by about 70%. Over three years, revenue grew from $650K to $1.9 million.',
    ],
    link: { label: 'Inside the purchasing system', href: '/work/school-operations/' },
  },
  {
    id: 'seedpay', years: '2024', place: 'Houston, Texas', title: 'The problem I kept seeing',
    text: ['Conversations with more than 15 school administrators pointed to what I was seeing at work: tuition, aid and donations tracked by hand, in separate places. I founded SeedPay to bring them together. It is still in development, with a first launch planned for 2027.'],
    link: { label: 'What SeedPay is, and isn’t yet', href: '/work/seedpay/' },
  },
  {
    id: 'next', years: 'Next', place: 'Wherever the problem is', title: 'Products that carry weight',
    text: ['I want to lead products that people depend on, in places where software has been an afterthought. If you are building something like that, I’d like to hear about it.'],
    link: { label: 'Get in touch', href: '/#contact' },
  },
]
