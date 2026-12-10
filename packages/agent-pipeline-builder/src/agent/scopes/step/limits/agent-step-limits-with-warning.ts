import type { TAgentSessionStepLimitWithWarning } from './agent-step-limits.types.js'

export const AGENT_SESSION_STEP_LIMITS_WITH_WARNING = [
  'input-token-count'
] as const satisfies readonly TAgentSessionStepLimitWithWarning[]
