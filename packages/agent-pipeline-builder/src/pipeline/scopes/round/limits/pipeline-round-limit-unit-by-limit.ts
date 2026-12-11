import type { TPipelineRoundLimitUnitByLimit } from './pipeline-round-limits.types.js'

export const PIPELINE_ROUND_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  cost: 'microdollar'
} as const satisfies TPipelineRoundLimitUnitByLimit
