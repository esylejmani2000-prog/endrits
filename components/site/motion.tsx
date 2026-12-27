'use client'

import Lenis from 'lenis'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

/** Smooth scrolling for mouse users, and the light that follows the pointer over glass. */
export function Motion() {
  const path = usePathname()
  useEffect(() => {
    const light = (e: PointerEvent) => {
      const g = (e.target as Element | null)?.closest?.<HTMLElement>('.glass')
      if (!g) return
      const b = g.getBoundingClientRect()
      g.style.setProperty('--x', `${e.clientX - b.left}px`)
      g.style.setProperty('--y', `${e.clientY - b.top}px`)
    }
    addEventListener('pointermove', light, { passive: true })
    const smooth = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches
    const lenis = smooth ? new Lenis({ lerp: 0.12, autoRaf: true, anchors: { offset: -96 } }) : null
    return () => { removeEventListener('pointermove', light); lenis?.destroy() }
  }, [path])
  return null
}
