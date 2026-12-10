import type { TAgentSessionLimit } from './agent-session-limits.types.js'

export const AGENT_SESSION_LIMITS = [
  'duration',
  'token-count',
  'cost',
  'agent-step-count',
  'tool-call-count',
  'repeated-agent-step-count',
  'subagent-depth'
] as const satisfies readonly TAgentSessionLimit[]
