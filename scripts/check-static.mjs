// Fails the build if the public export contains anything private, or a link that goes nowhere.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const out = '.next-static'
const files = readdirSync(out, { recursive: true }).map(String).filter((f) => statSync(join(out, f)).isFile())
const problems = []

for (const f of files) {
  if (/^(dashboard|api)(\/|$)/.test(f)) problems.push(`${f}: private route in the public build`)
  if (!/\.(html|js|txt|json|css|xml|webmanifest)$/.test(f)) continue
  const text = readFileSync(join(out, f), 'utf8')
  for (const word of ['DATABASE_URL', 'NEXTAUTH_SECRET', 'GOOGLE_SHEET_ID', 'SERVICE_ACCOUNT', 'OWNER_EMAILS', 'BEGIN PRIVATE KEY', 'docs.google.com/spreadsheets', 'Endrit OS', 'Quick check-in'])
    if (text.includes(word)) problems.push(`${f}: contains "${word}"`)
  if (!f.endsWith('.html')) continue
  for (const [, raw] of text.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)) {
    const path = decodeURIComponent(raw)
    if (!existsSync(join(out, path.endsWith('/') ? `${path}index.html` : path))) problems.push(`${f}: broken link ${path}`)
  }
}
if (files.filter((f) => f.endsWith('.html')).length < 9) problems.push('pages are missing from the export')
if (problems.length) { console.error([...new Set(problems)].join('\n')); process.exit(1) }
console.log(`static export: ${files.length} files, nothing private, no broken links`)
