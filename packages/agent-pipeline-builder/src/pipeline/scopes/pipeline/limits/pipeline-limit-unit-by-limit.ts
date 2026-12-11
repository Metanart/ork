import type { TPipelineLimitUnitByLimit } from './pipeline-limits.types.js'

export const PIPELINE_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  cost: 'microdollar',
  'pipeline-step-count': 'count',
  'agent-session-count': 'count'
} as const satisfies TPipelineLimitUnitByLimit
