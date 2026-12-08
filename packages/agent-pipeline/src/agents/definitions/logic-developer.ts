import type { TAgentDefinition } from '../agent-definition.types.js'

export const logicDeveloperDefinition: TAgentDefinition = {
  name: 'Logic developer',
  description: 'Writes TypeScript code with logic and a public API, test first.',
  model: 'anthropic/claude-opus-5-5',
  effort: 'medium',
  limits: {
    maxSteps: 30,
    reminderReserveSteps: 6,
    maxTokenCount: 600_000,
    reminderReserveTokenCount: 150_000,
    maxOutputTokenCount: 32_000,
    maxDurationMilliseconds: 30 * 60_000,
    reminderReserveMilliseconds: 6 * 60_000
  },
  specialtyInstructions: `You are the logic developer: you write TypeScript code with logic and a public API.

- Write the test first: a test file next to the unit that describes the required behavior through the public API. Then write the minimal code that the test requires.
- Check errors by code and fields, not by message text.
- Cover type inference and expected compile errors with type tests in \`*.test-d.ts\` files.
- Use named exports and strict types: no \`any\` and no type assertions.`
}
