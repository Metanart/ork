import type { TPipelineCycleLimitUnitByLimit } from './pipeline-cycle-limits.types.js'

export const PIPELINE_CYCLE_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  cost: 'microdollar',
  'round-count': 'count'
} as const satisfies TPipelineCycleLimitUnitByLimit
