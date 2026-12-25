import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests run against the production build (`npm run build:local && npm run test:e2e`).
 * Set PW_CHROME=/path/to/chrome to use a system browser instead of `npx playwright install chromium`.
 */
const executablePath = process.env.PW_CHROME || undefined

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', launchOptions: { executablePath, args: ['--no-sandbox'] } },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /smoke/ },
  ],
})
