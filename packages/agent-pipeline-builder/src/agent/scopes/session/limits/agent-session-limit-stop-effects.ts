import type { TAgentSessionLimitStopEffects } from './agent-session-limits.types.js'

export const DEFAULT_AGENT_SESSION_LIMIT_STOP_EFFECTS = {
  duration: 'end-after-agent-step',
  'token-count': 'end-after-agent-step',
  cost: 'end-after-agent-step',
  'agent-step-count': 'end-after-agent-step',
  'tool-call-count': 'end-after-agent-step',
  'repeated-agent-step-count': 'end-after-agent-step',
  'subagent-depth': 'end-after-agent-step'
} as const satisfies TAgentSessionLimitStopEffects
