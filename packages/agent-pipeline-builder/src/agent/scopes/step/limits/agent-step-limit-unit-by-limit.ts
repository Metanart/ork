import type { TAgentSessionStepLimitUnitByLimit } from './agent-step-limits.types.js'

export const AGENT_SESSION_STEP_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  cost: 'microdollar',
  'tool-call-count': 'count',
  'input-token-count': 'token',
  'output-token-count': 'token'
} as const satisfies TAgentSessionStepLimitUnitByLimit
