import './globals.css'
import type { Metadata, Viewport } from 'next'
import { SITE } from '@/content/site'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}, product and operations`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  icons: { icon: [{ url: '/favicon.png', type: 'image/png', sizes: '72x72' }], apple: '/apple-touch-icon.png' },
}
export const viewport: Viewport = { themeColor: [{ color: '#0F1B2D' }] }

// Runs before first paint so the chosen theme never flashes.
const theme = `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')d.dataset.theme=t}catch(e){}})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body>{children}</body>
    </html>
  )
}
