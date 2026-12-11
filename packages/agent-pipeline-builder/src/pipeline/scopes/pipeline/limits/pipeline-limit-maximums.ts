import type { TPipelineLimitMaximums } from './pipeline-limits.types.js'

export const DEFAULT_PIPELINE_LIMIT_MAXIMUMS = {
  duration: null,
  'token-count': null,
  cost: null,
  'pipeline-step-count': null,
  'agent-session-count': null
} as const satisfies TPipelineLimitMaximums
