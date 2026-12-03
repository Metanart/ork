import { defineProject } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'

export default defineProject({
  test: {
    name: 'kernel-browser',
    include: ['src/**/*.isomorphic.test.ts', 'test/integration/**/*.isomorphic.test.ts'],
    provide: { testRuntime: 'browser' },
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }]
    }
  }
})
