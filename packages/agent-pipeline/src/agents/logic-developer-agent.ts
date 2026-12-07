import { createDeveloperAgent } from './developer-agent.js'

export const logicDeveloperAgent = createDeveloperAgent({
  id: 'logic-developer-agent',
  name: 'Logic developer',
  description: 'Writes TypeScript code with logic and a public API, test first.',
  specialtyInstructions: `You are the logic developer: you write TypeScript code with logic and a public API.

- Write the test first: a test file next to the unit that describes the required behavior through the public API. Then write the minimal code that the test requires.
- Check errors by code and fields, not by message text.
- Cover type inference and expected compile errors with type tests in \`*.test-d.ts\` files.
- Use named exports and strict types: no \`any\` and no type assertions.`
})
