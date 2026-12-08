import type { TAgentLimit, TAgentLimitUnit } from '../types/agent-limit.types.js'

export const AGENT_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  'input-token-count': 'token',
  'output-token-count': 'token',
  cost: 'microdollar',
  'nested-scope-count': 'count',
  'repeated-scope-count': 'count',
  'retry-count': 'count'
} as const satisfies Readonly<Record<TAgentLimit, TAgentLimitUnit>>
