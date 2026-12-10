import type { TAgentSessionStepLimitMaximums } from './agent-step-limits.types.js'

export const DEFAULT_AGENT_SESSION_STEP_LIMIT_MAXIMUMS = {
  duration: null,
  'token-count': null,
  cost: null,
  'tool-call-count': null,
  'input-token-count': null,
  'output-token-count': null
} as const satisfies TAgentSessionStepLimitMaximums
