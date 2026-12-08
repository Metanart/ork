import type { TAgentLimitNouns } from '../types/agent-limit-noun.types.js'

export const AGENT_LIMIT_NOUNS = {
  task: {
    duration: 'time',
    'token-count': 'tokens',
    'input-token-count': 'input tokens',
    'output-token-count': 'output tokens',
    cost: 'budget',
    'nested-scope-count': 'sessions',
    'repeated-scope-count': 'repeats'
  },
  session: {
    duration: 'time',
    'token-count': 'tokens',
    'input-token-count': 'input tokens',
    'output-token-count': 'output tokens',
    cost: 'budget',
    'nested-scope-count': 'steps',
    'repeated-scope-count': 'repeats'
  },
  step: {
    duration: 'time',
    'token-count': 'tokens',
    'input-token-count': 'input tokens',
    'output-token-count': 'output tokens',
    cost: 'budget',
    'nested-scope-count': 'tool calls',
    'retry-count': 'retries'
  },
  tool: {
    duration: 'time',
    'output-token-count': 'output tokens',
    'retry-count': 'retries'
  }
} as const satisfies TAgentLimitNouns
