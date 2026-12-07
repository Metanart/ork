import { defineProject } from 'vitest/config'

export default defineProject({
  test: {
    name: 'agent-pipeline',
    include: ['src/**/*.test.ts']
  }
})
