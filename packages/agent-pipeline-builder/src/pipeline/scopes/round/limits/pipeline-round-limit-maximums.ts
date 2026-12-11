import type { TPipelineRoundLimitMaximums } from './pipeline-round-limits.types.js'

export const DEFAULT_PIPELINE_ROUND_LIMIT_MAXIMUMS = {
  duration: null,
  'token-count': null,
  cost: null
} as const satisfies TPipelineRoundLimitMaximums
