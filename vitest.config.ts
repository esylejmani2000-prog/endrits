import { defineConfig } from 'vitest/config'

const root = import.meta.dirname
export default defineConfig({
  resolve: { alias: { '@': root, 'server-only': `${root}/tests/empty.ts` } },
  test: { include: ['tests/**/*.test.ts'], fileParallelism: true },
})
