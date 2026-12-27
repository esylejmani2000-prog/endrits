import type { NextConfig } from 'next'

/**
 * Two builds from one codebase:
 *  - `npm run build:static` (STATIC_EXPORT=1): public pages only, for GitHub Pages.
 *    Files ending in .private.ts(x) are not routes in this mode, so /dashboard and
 *    every API endpoint are absent from the output rather than merely hidden.
 *  - `npm run build`: the full app, for a host with a server (Vercel).
 */
const isStatic = process.env.STATIC_EXPORT === '1'

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
].join('; ')

const common = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
]
const secret = [
  { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
]

const config: NextConfig = {
  trailingSlash: true,
  poweredByHeader: false,
  agentRules: false,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_STATIC: isStatic ? '1' : '' },
  pageExtensions: isStatic ? ['tsx', 'ts'] : ['private.tsx', 'private.ts', 'tsx', 'ts'],
  ...(isStatic
    ? { output: 'export' as const, distDir: '.next-static' }
    : {
        async headers() {
          return [
            { source: '/:path*', headers: common },
            { source: '/dashboard/:path*', headers: secret },
            { source: '/api/:path*', headers: secret },
          ]
        },
      }),
}

export default config
