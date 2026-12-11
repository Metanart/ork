import type { TAgentPreset, TPipelineCyclePreset } from '@metanart/agent-pipeline-builder'

import type { TAgentSessionEndReason } from '@/agents'

export const AGENT_ENDED_SESSION_END_REASON = 'agent-ended' satisfies TAgentSessionEndReason

export const CYCLE_STOP_LIMITS = [
  'round-count'
] as const satisfies readonly (keyof TPipelineCyclePreset['limits'])[]

export const AGENT_SESSION_LIMIT_BY_END_REASON = {
  'agent-step-limit': 'agent-step-count',
  'repeated-agent-step-limit': 'repeated-agent-step-count'
} as const satisfies Readonly<
  Record<
    Exclude<TAgentSessionEndReason, typeof AGENT_ENDED_SESSION_END_REASON>,
    keyof TAgentPreset['session']['limits']
  >
>
