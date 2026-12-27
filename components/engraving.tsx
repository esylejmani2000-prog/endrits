'use client'

import { useEffect, useRef } from 'react'

/** [petals, inner radius 0–1, bands] */
export type Pattern = readonly [number, number, number]
const POINTS = 420
const LINES = 13

/** Radius of one line of the pattern at an angle. Whole-number petals keep every line closed. */
function radius([petals, inner, bands]: Pattern, band: number, line: number, a: number, t: number) {
  const step = (1 - inner) / bands
  const mid = inner + step * (band + 0.5)
  const n = petals * (band + 1) - (band % 2 ? petals / 2 | 0 : 0)
  const dir = band % 2 ? -1 : 1
  const phase = (line / LINES) * Math.PI * 2 + t * dir * (0.5 + band * 0.12)
  return mid + step * 0.62 * Math.sin(n * a + phase) * (0.8 + 0.2 * Math.cos(petals * a))
}

/**
 * Guilloché: the woven line-work engraved on banknotes. Drawn once, line by line, then left
 * to drift very slowly. Moves aside slightly under the pointer and morphs when `pattern` changes.
 */
export function Engraving({ pattern, className, aspect = 1, alpha = 0.5, live = false, draw = false, amount = 1 }: { pattern: Pattern; className?: string; aspect?: number; alpha?: number; live?: boolean; draw?: boolean; /** Share of the circle to engrave, 0–1. */ amount?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const next = useRef(pattern)
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    next.current = pattern
    wake.current()
  }, [pattern])

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let from = next.current
    let to = next.current
    let morphAt = -Infinity
    let start = 0
    let raf = 0
    let last = 0
    let visible = false
    let w = 0
    let h = 0
    let color = ''
    const pointer = { x: 0, y: 0, on: 0, goal: 0 }

    const paint = (now: number) => {
      if (!w) return
      const t = still || !live ? 0.6 : now / 14000
      const sweep = still || !draw ? 1 : Math.min(1, (now - start) / 2600)
      const eased = 1 - (1 - sweep) ** 3
      const m = still ? 1 : Math.min(1, (now - morphAt) / 1400)
      const mix = m < 0.5 ? 4 * m ** 3 : 1 - (-2 * m + 2) ** 3 / 2
      pointer.on += (pointer.goal - pointer.on) * 0.08
      const cx = w / 2
      const cy = h / 2
      const ry = Math.min(cy, cx / aspect) * 0.97
      const rx = ry * aspect
      ctx.clearRect(0, 0, w, h)
      ctx.lineWidth = Math.max(0.55, w / 1500)
      const count = Math.ceil(POINTS * eased * amount)
      const bands = Math.max(from[2], to[2])
      for (let b = 0; b < bands; b++) {
        const inA = b < from[2]
        const inB = b < to[2]
        const fade = inA && inB ? 1 : inB ? mix : 1 - mix
        if (fade <= 0.01) continue
        ctx.strokeStyle = `rgb(${color} / ${alpha * fade * (1 - (b / bands) * 0.55)})`
        ctx.beginPath()
        for (let l = 0; l < LINES; l++)
          for (let i = 0; i <= count; i++) {
            const a = (i / POINTS) * Math.PI * 2 - Math.PI / 2
            const ra = radius(from, Math.min(b, from[2] - 1), l, a, t)
            const r = mix >= 1 ? radius(to, Math.min(b, to[2] - 1), l, a, t) : ra + (radius(to, Math.min(b, to[2] - 1), l, a, t) - ra) * mix
            let x = cx + Math.cos(a) * r * rx
            let y = cy + Math.sin(a) * r * ry
            if (pointer.on > 0.01) {
              const dx = x - pointer.x
              const dy = y - pointer.y
              const push = Math.exp(-(dx * dx + dy * dy) / (w * w * 0.012)) * 9 * pointer.on
              const d = Math.hypot(dx, dy) || 1
              x += (dx / d) * push
              y += (dy / d) * push
            }
            if (i) ctx.lineTo(x, y)
            else ctx.moveTo(x, y)
          }
        ctx.stroke()
      }
      return sweep < 1 || m < 1 || pointer.goal !== 0 || pointer.on > 0.01
    }
    const loop = (now: number) => {
      raf = 0
      if (!visible) return
      if (now - last >= 32) {
        last = now
        if (!paint(now) && (!live || still)) return
      }
      raf = requestAnimationFrame(loop)
    }
    const run = () => { if (!raf && visible) raf = requestAnimationFrame(loop) }
    wake.current = () => {
      if (next.current === to) return
      from = to
      to = next.current
      morphAt = performance.now()
      run()
    }
    const measure = () => {
      const dpr = Math.min(devicePixelRatio, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      color = getComputedStyle(canvas).getPropertyValue('--engrave').trim()
      if (visible) paint(performance.now())
    }
    const resize = new ResizeObserver(measure)
    const theme = new MutationObserver(measure)
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !start) start = performance.now()
      run()
    })
    const move = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect()
      pointer.x = e.clientX - b.left
      pointer.y = e.clientY - b.top
      pointer.goal = pointer.x > 0 && pointer.y > 0 && pointer.x < b.width && pointer.y < b.height ? 1 : 0
      if (pointer.goal) run()
    }
    resize.observe(canvas)
    seen.observe(canvas)
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    if (!still && live && matchMedia('(hover: hover)').matches) addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      seen.disconnect()
      theme.disconnect()
      removeEventListener('pointermove', move)
    }
  }, [alpha, amount, aspect, draw, live])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
