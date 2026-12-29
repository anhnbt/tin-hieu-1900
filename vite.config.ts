import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  // The second page is only a trial of the ostrich's movements.
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'thu-da-dieu.html'] } },
  test: { include: ['tests/**/*.test.ts'] },
})
