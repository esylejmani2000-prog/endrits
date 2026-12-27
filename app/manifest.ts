import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Endrit Sylejmani', short_name: 'Endrit', start_url: '/', display: 'browser', background_color: '#0F1B2D', theme_color: '#0F1B2D', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }] }
}
