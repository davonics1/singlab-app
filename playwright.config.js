import { defineConfig, devices } from '@playwright/test'

// Browser smoke tests (F10). GitHub Actions installs the browser and
// runs these against a production preview build. The preview is built
// with dummy Supabase env values unless real ones are present in the
// environment, so the app boots signed-out without network access to
// a real project (the fail-fast guard in src/supabase.js requires the
// variables to exist).
//
// PLAYWRIGHT_CHROMIUM_PATH exists only for restricted sandboxes where
// the Playwright browser CDN is unreachable; CI never sets it.
const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    ...(chromiumExecutable
      ? {
          launchOptions: {
            executablePath: chromiumExecutable,
            args: ['--no-sandbox', '--disable-gpu']
          }
        }
      : {})
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: {
    command:
      'npm run build && npm run preview -- --port 4173 --host 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      VITE_SUPABASE_URL:
        process.env.VITE_SUPABASE_URL || 'https://example.local',
      VITE_SUPABASE_ANON_KEY:
        process.env.VITE_SUPABASE_ANON_KEY || 'e2e-dummy-anon-key'
    }
  }
})
