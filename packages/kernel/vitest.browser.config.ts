import { defineProject } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'

export default defineProject({
  test: {
    name: 'kernel-browser',
    include: ['src/**/*.isomorphic.test.ts'],
    provide: { testRuntime: 'browser' },
    api: { host: '127.0.0.1' },
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }]
    }
  }
})
