import type { TAgentSessionStepLimitStopEffects } from './agent-step-limits.types.js'

export const DEFAULT_AGENT_SESSION_STEP_LIMIT_STOP_EFFECTS = {
  duration: 'interrupt',
  'token-count': 'truncate-answer',
  cost: 'end-after-tool-call',
  'tool-call-count': 'end-after-tool-call',
  'input-token-count': 'interrupt',
  'output-token-count': 'truncate-answer'
} as const satisfies TAgentSessionStepLimitStopEffects
