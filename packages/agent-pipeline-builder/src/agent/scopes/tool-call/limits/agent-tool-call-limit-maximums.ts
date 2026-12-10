import type { TAgentToolCallLimitMaximums } from './agent-tool-call-limits.types.js'

export const DEFAULT_AGENT_TOOL_CALL_LIMIT_MAXIMUMS = {
  duration: 600_000,
  'token-count': null,
  cost: null,
  'tool-result-token-count': 20_000
} as const satisfies TAgentToolCallLimitMaximums
