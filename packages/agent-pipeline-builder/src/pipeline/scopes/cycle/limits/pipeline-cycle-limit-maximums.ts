import type { TPipelineCycleLimitMaximums } from './pipeline-cycle-limits.types.js'

export const DEFAULT_PIPELINE_CYCLE_LIMIT_MAXIMUMS = {
  duration: null,
  'token-count': null,
  cost: null,
  'round-count': 3
} as const satisfies TPipelineCycleLimitMaximums
