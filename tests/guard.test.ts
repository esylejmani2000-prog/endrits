import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isOwnerEmail } from '@/server/owner'

const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]))
const files = ['app', 'components', 'content', 'lib', 'server'].flatMap(walk).filter((f) => /\.tsx?$/.test(f))
const read = (f: string) => readFileSync(f, 'utf8')

describe('private code stays private', () => {
  it('only a short list of files may open an unguarded database connection', () =>
    expect(files.filter((f) => /\brawDb\b/.test(read(f)) && f !== 'server/db.ts').sort()).toEqual(['app/api/contact/route.private.ts', 'app/api/cron/daily/route.private.ts', 'server/auth.ts', 'server/site-db.ts']))
  it('every dashboard and API route is left out of the public build', () =>
    expect(files.filter((f) => /^app\/(dashboard|api)\//.test(f) && !/\.private\.tsx?$/.test(f))).toEqual([]))
  it('every exported query checks the owner first', () => {
    const bodies = read('server/queries.ts').split(/^export async function /m).slice(1)
    expect(bodies.length).toBeGreaterThan(10)
    for (const b of bodies) expect(b.split('\n')[1], b.split('(')[0]).toContain('await ownerDb()')
  })
  it('every exported action goes through the owner check', () => {
    const src = read('server/actions.ts')
    const names = [...src.matchAll(/^export (?:const|async function) (\w+)(.*)$/gm)]
    expect(names.length).toBeGreaterThan(20)
    for (const [, name, rest] of names) expect(rest, name).toContain('= ownerAction(')
  })
  it('every dashboard page loads the shell, which refuses strangers', () => {
    expect(read('app/dashboard/(os)/layout.private.tsx')).toContain('await requireOwner()')
    for (const f of files.filter((x) => /\(os\)\/.*page\.private\.tsx$/.test(x))) expect(read(f), f).toMatch(/get(Shell|Finance|Records|Journal)\(/)
  })
  it('server modules can’t be bundled for the browser', () => {
    for (const f of files.filter((x) => x.startsWith('server/') && !/schema|owner|actions/.test(x))) expect(read(f), f).toContain("import 'server-only'")
    for (const f of files.filter((x) => read(x).startsWith("'use client'"))) expect(read(f), f).not.toMatch(/import (?!type)[^\n]*from '@\/server\/(?!actions)/)
  })
})

describe('the allowlist', () => {
  it('fails closed', () => { process.env.OWNER_EMAILS = ''; expect(isOwnerEmail('a@example.com')).toBe(false); expect(isOwnerEmail('')).toBe(false); expect(isOwnerEmail(undefined)).toBe(false) })
  it('needs an exact match', () => { process.env.OWNER_EMAILS = 'Me@example.com, other@example.com'; expect(isOwnerEmail('me@example.com')).toBe(true); expect(isOwnerEmail('xme@example.com')).toBe(false); expect(isOwnerEmail('me@example.com.evil.io')).toBe(false) })
})
