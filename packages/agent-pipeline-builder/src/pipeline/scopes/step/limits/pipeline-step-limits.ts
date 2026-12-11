import type { TPipelineStepLimit } from './pipeline-step-limits.types.js'

export const PIPELINE_STEP_LIMITS = [
  'duration',
  'token-count',
  'cost',
  'agent-session-count'
] as const satisfies readonly TPipelineStepLimit[]
