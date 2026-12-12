import type {
  TAgentPreset,
  TPipelineCyclePreset,
  TPipelinePreset,
  TPipelineStepPreset
} from '@metanart/agent-pipeline-builder'

import type { TAgentSessionEndReason } from '@/agents'

export const AGENT_ENDED_SESSION_END_REASON = 'agent-ended' satisfies TAgentSessionEndReason

export const TOKEN_ALLOWANCE_SESSION_END_REASON = 'token-allowance' satisfies TAgentSessionEndReason

export const DEADLINE_SESSION_END_REASON = 'deadline' satisfies TAgentSessionEndReason

export const SESSION_ENDING_STOP_EFFECT = 'end-after-agent-step' satisfies NonNullable<
  TPipelinePreset['limits']['duration']
>['stopEffect']

export const PIPELINE_STOP_LIMITS = [
  'duration',
  'token-count',
  'pipeline-step-count',
  'agent-session-count'
] as const satisfies readonly (keyof TPipelinePreset['limits'])[]

export const PIPELINE_STEP_STOP_LIMITS = [
  'agent-session-count'
] as const satisfies readonly (keyof TPipelineStepPreset['limits'])[]

export const CYCLE_STOP_LIMITS = [
  'round-count'
] as const satisfies readonly (keyof TPipelineCyclePreset['limits'])[]

export const AGENT_SESSION_LIMIT_BY_END_REASON = {
  'agent-step-limit': 'agent-step-count',
  'repeated-agent-step-limit': 'repeated-agent-step-count',
  'duration-limit': 'duration',
  'token-limit': 'token-count',
  'tool-call-limit': 'tool-call-count'
} as const satisfies Readonly<
  Record<
    Exclude<
      TAgentSessionEndReason,
      | typeof AGENT_ENDED_SESSION_END_REASON
      | typeof TOKEN_ALLOWANCE_SESSION_END_REASON
      | typeof DEADLINE_SESSION_END_REASON
    >,
    keyof TAgentPreset['session']['limits']
  >
>
