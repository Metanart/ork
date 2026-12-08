import type { TAgentLimitDescriptions } from '../types/agent-limit-description.types.js'

export const AGENT_LIMIT_DESCRIPTIONS = {
  duration: 'Time from the start of the scope.',
  'token-count': 'Tokens of the scope, input and output together, cache reads and writes included.',
  'input-token-count': 'Input tokens that the scope sends to the model.',
  'output-token-count':
    'Output tokens of the scope: of the model, thinking and tool inputs included, or of a tool.',
  cost: 'Money the scope spends, counted from its tokens at the price of the model and of the cache.',
  'nested-scope-count':
    'Scopes inside the scope: sessions of a task, steps of a session, tool calls of a step.',
  'repeated-scope-count': 'Identical scopes in a row, a sign that the work makes no progress.',
  'retry-count': 'Repeats of the scope after it failed.'
} as const satisfies TAgentLimitDescriptions
