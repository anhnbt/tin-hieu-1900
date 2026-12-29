import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5281'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  use: { baseURL },
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 14'] } },
    { name: 'desktop', use: { channel: 'chrome', viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 5281 --strictPort --mode e2e',
    url: baseURL,
    reuseExistingServer: false,
  },
})
