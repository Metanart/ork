import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

import { resolveTestingModeConfig } from './src/testing-mode/testing-mode.js'
import { TIMEOUTS } from './src/timeouts/timeouts.js'

const directory = path.dirname(fileURLToPath(import.meta.url))

dotenv.config({ path: path.resolve(directory, '.env') })

const testingModeConfig = resolveTestingModeConfig()

const baseUrl = process.env.BASE_URL

if (!baseUrl) {
  throw new Error('BASE_URL is not set')
}

export default defineConfig({
  testDir: './specs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: testingModeConfig.retries,
  workers: testingModeConfig.workers,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-results.json' }]
  ],
  use: {
    baseURL: baseUrl,
    actionTimeout: TIMEOUTS.SHORT,
    navigationTimeout: TIMEOUTS.SHORT,
    trace: testingModeConfig.trace,
    screenshot: testingModeConfig.screenshot,
    video: testingModeConfig.video,
    headless: testingModeConfig.headless
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 }
      }
    }
  ]
})
