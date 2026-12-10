import type { TAgentSessionStepLimit } from './agent-step-limits.types.js'

export const AGENT_SESSION_STEP_LIMITS = [
  'duration',
  'token-count',
  'cost',
  'tool-call-count',
  'input-token-count',
  'output-token-count'
] as const satisfies readonly TAgentSessionStepLimit[]
