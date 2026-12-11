import type { TPipelineStepLimitMaximums } from './pipeline-step-limits.types.js'

export const DEFAULT_PIPELINE_STEP_LIMIT_MAXIMUMS = {
  duration: null,
  'token-count': null,
  cost: null,
  'agent-session-count': null
} as const satisfies TPipelineStepLimitMaximums
