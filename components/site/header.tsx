'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../icons'
import { Logo, Symbol } from '../logo'
import { ThemeToggle } from '../theme-toggle'

const links = [{ href: '/#story', label: 'Story' }, { href: '/work/', label: 'Work' }, { href: '/about/', label: 'Experience' }, { href: '/contact/', label: 'Contact' }]

export function Header({ resume }: { resume: string }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const bar = useRef<HTMLElement>(null)
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus() } }
    const away = (e: Event) => { if (!bar.current?.contains(e.target as Node)) setOpen(false) }
    addEventListener('keydown', key)
    addEventListener('pointerdown', away)
    addEventListener('focusin', away)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', away); removeEventListener('focusin', away) }
  }, [open])
  const current = (href: string) => (!href.includes('#') && path.startsWith(href) ? 'page' : undefined)

  return (
    <header ref={bar} className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <div className="glass mx-auto max-w-[76rem] rounded-2xl">
        <div className="flex min-h-16 items-center gap-1 pl-5 pr-3">
          <Link href="/" className="mr-auto rounded py-2" aria-label="Endrit Sylejmani, home"><span className="max-sm:hidden"><Logo className="h-auto w-[208px]" /></span><span className="sm:hidden"><Symbol className="h-11 w-auto" /></span></Link>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={current(l.href)} className="grid min-h-11 place-items-center px-4 font-semibold text-muted transition-colors hover:text-ink aria-[current]:text-accent">{l.label}</Link>
            ))}
            <a href={resume} className="btn btn-line btn-small mx-2">Résumé</a>
          </nav>
          <ThemeToggle />
          <button ref={button} type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-wash lg:hidden">
            <Icon name={open ? 'close' : 'menu'} /> <span className="max-[379px]:sr-only">Menu</span>
          </button>
        </div>
        <nav id="menu" aria-label="Main" hidden={!open} className="border-t border-line p-3 lg:hidden">
          {[...links, { href: resume, label: 'Résumé' }].map((l) => (
            <Link key={l.href} href={l.href} aria-current={current(l.href)} onClick={() => setOpen(false)} className="display flex min-h-13 items-center rounded-lg px-3 text-2xl hover:bg-wash aria-[current]:text-accent">{l.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
