import type { TAgentToolCallLimit } from './agent-tool-call-limits.types.js'

export const AGENT_TOOL_CALL_LIMITS = [
  'duration',
  'token-count',
  'cost',
  'tool-result-token-count'
] as const satisfies readonly TAgentToolCallLimit[]
