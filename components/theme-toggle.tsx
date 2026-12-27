'use client'
import { Icon } from './icons'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const flip = () => {
    const d = document.documentElement
    const theme = d.dataset.theme === 'light' ? 'dark' : 'light'
    d.dataset.theme = theme
    try { localStorage.setItem('theme', theme) } catch { /* private window: the choice lasts for this page */ }
  }
  return (
    <button type="button" onClick={flip} aria-label="Switch between light and dark" className={`grid size-11 place-items-center rounded-lg hover:bg-wash ${className}`}>
      <span className="logo-dark"><Icon name="sun" /></span>
      <span className="logo-light"><Icon name="moon" /></span>
    </button>
  )
}
