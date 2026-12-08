import type { TAgentLimit, TAgentLimitDetails } from './agent-limit.types.js'

export const AGENT_LIMITS: Readonly<Record<TAgentLimit, TAgentLimitDetails>> = {
  duration: {
    unit: 'millisecond',
    description: 'Time from the start of the scope.'
  },
  'token-count': {
    unit: 'token',
    description: 'Tokens of the scope, input and output together, cache reads and writes included.'
  },
  'input-token-count': {
    unit: 'token',
    description: 'Input tokens that the scope sends to the model.'
  },
  'output-token-count': {
    unit: 'token',
    description:
      'Output tokens of the scope: of the model, thinking and tool inputs included, or of a tool.'
  },
  cost: {
    unit: 'microdollar',
    description:
      'Money the scope spends, counted from its tokens at the price of the model and of the cache.'
  },
  'nested-scope-count': {
    unit: 'count',
    description:
      'Scopes inside the scope: sessions of a task, steps of a session, tool calls of a step.'
  },
  'repeated-scope-count': {
    unit: 'count',
    description: 'Identical scopes in a row, a sign that the work makes no progress.'
  },
  'retry-count': {
    unit: 'count',
    description: 'Repeats of the scope after it failed.'
  }
}
