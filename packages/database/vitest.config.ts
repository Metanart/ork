import { defineProject } from 'vitest/config'

export default defineProject({
  test: {
    name: 'database',
    include: ['src/**/*.test.ts', 'test/integration/**/*.test.ts'],
    typecheck: {
      enabled: true,
      include: ['src/**/*.test-d.ts'],
      tsconfig: './tsconfig.json'
    }
  }
})
