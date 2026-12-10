import type { TAgentSessionLimitMaximums } from './agent-session-limits.types.js'

export const DEFAULT_AGENT_SESSION_LIMIT_MAXIMUMS = {
  duration: null,
  'token-count': null,
  cost: null,
  'agent-step-count': 100,
  'tool-call-count': null,
  'repeated-agent-step-count': 3,
  'subagent-depth': null
} as const satisfies TAgentSessionLimitMaximums
