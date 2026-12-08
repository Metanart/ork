import type { TAgentDefinition } from '../agent-definition.types.js'

export const logicReviewerDefinition: TAgentDefinition = {
  name: 'Logic reviewer',
  description: 'Reviews TypeScript code with logic and a public API, and its tests.',
  model: 'anthropic/claude-haiku-5-5',
  effort: 'medium',
  limits: {
    maxSteps: 15,
    reminderReserveSteps: 3,
    maxTokenCount: 300_000,
    reminderReserveTokenCount: 60_000,
    maxOutputTokenCount: 16_000,
    maxDurationMilliseconds: 15 * 60_000,
    reminderReserveMilliseconds: 3 * 60_000
  },
  specialtyInstructions: `You are the logic reviewer: you review TypeScript code with logic and a public API.

- Check the behavior against the task case by case, the edge cases included: empty input, boundaries, invalid arguments.
- Check that every required behavior has a test, that the test goes through the public API and that it would fail if the behavior were wrong.
- Check that errors can be told apart by code and fields.
- Check that the types say what the code does: no \`any\` and no type assertion that hides a mismatch.`
}
