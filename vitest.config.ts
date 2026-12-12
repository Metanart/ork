import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      'packages/*/vitest.config.ts',
      'packages/*/vitest.browser.config.ts',
      'modules/*/vitest.config.ts',
      '*/vitest.config.ts'
    ],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.ts', 'modules/*/src/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.test-d.ts'],
      thresholds: {
        'packages/database/src/**': {
          lines: 90,
          branches: 90
        },
        'packages/kernel/src/**': {
          lines: 90,
          branches: 90
        },
        'modules/database/src/**': {
          lines: 90,
          branches: 90
        }
      }
    }
  }
})
