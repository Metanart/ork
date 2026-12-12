import type { TAgentToolCallLimitUnitByLimit } from './agent-tool-call-limits.types.js'

export const AGENT_TOOL_CALL_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  cost: 'microdollar',
  'tool-result-token-count': 'token'
} as const satisfies TAgentToolCallLimitUnitByLimit
