import type { TAgentToolCallLimitStopEffects } from './agent-tool-call-limits.types.js'

export const DEFAULT_AGENT_TOOL_CALL_LIMIT_STOP_EFFECTS = {
  duration: 'interrupt',
  'token-count': 'interrupt',
  cost: 'interrupt',
  'tool-result-token-count': 'truncate-tool-result'
} as const satisfies TAgentToolCallLimitStopEffects
