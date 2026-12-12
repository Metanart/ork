import { fileURLToPath } from 'node:url'
import { defineProject } from 'vitest/config'

export default defineProject({
  resolve: {
    alias: {
      '@metanart/database': fileURLToPath(
        new URL('../../packages/database/src/index.ts', import.meta.url)
      ),
      '@metanart/kernel': fileURLToPath(
        new URL('../../packages/kernel/src/index.ts', import.meta.url)
      )
    }
  },
  test: {
    name: 'database-module',
    include: ['src/**/*.test.ts', 'test/integration/**/*.test.ts'],
    typecheck: {
      enabled: true,
      include: ['src/**/*.test-d.ts'],
      tsconfig: './tsconfig.json'
    }
  }
})
