import type { TAgentSessionLimitUnitByLimit } from './agent-session-limits.types.js'

export const AGENT_SESSION_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  cost: 'microdollar',
  'agent-step-count': 'count',
  'tool-call-count': 'count',
  'repeated-agent-step-count': 'count',
  'subagent-depth': 'count'
} as const satisfies TAgentSessionLimitUnitByLimit
