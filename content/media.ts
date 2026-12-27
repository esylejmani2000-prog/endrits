/** Source files live in content/media-src. scripts/images.mjs resizes them and strips all metadata. */
export const media = {
  portrait: { file: 'portrait.webp', alt: 'Endrit Sylejmani in a dark navy coat, looking to one side, with a fountain behind him.' },
  graduation: { file: 'graduation.webp', alt: 'Endrit Sylejmani in a graduation gown in front of the Golden Gate Bridge.' },
  medal: { file: 'medal.webp', alt: 'Endrit Sylejmani receiving the Presidential Medal, standing between two flags of Kosovo.' },
  'seedpay-homepage': { file: 'seedpay-homepage.png', alt: 'SeedPay prototype homepage with the headline “Tuition, fees and giving, all in one place” beside a sample bill for $550.00.' },
  'seedpay-parent-bill': { file: 'seedpay-parent-bill.png', alt: 'Sample family bill: $1,150 tuition and a $100 fee, less a $200 award and $500 of outside funding, leaving $550.00.', caption: 'A family sees what was charged, what was applied and what is left.' },
  'seedpay-aid-status': { file: 'seedpay-aid-status.png', alt: 'Sample financial aid status with a $400.00 award waiting for the family to accept.', caption: 'Accepting an award posts one credit. Declined offers never change a balance.' },
  'seedpay-admin-queue': { file: 'seedpay-admin-queue.png', alt: 'Sample school overview listing a failed payment, an overdue invoice, aid reviews and unmatched funding.', caption: 'Staff start from the exceptions.' },
  'seedpay-giving': { file: 'seedpay-giving.png', alt: 'Sample donation page: $400 raised of $15,000 for a library fund.', caption: 'Donations stay separate from tuition and aid.' },
} satisfies Record<string, { file: string; alt: string; caption?: string }>
export type MediaId = keyof typeof media
