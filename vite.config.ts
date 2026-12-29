import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  // The second page is for friends to try: only the ostrich, up to the first junction.
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'thu-da-dieu.html'] } },
  test: { include: ['tests/**/*.test.ts'] },
})
