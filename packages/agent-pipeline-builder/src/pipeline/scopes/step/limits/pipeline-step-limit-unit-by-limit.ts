import type { TPipelineStepLimitUnitByLimit } from './pipeline-step-limits.types.js'

export const PIPELINE_STEP_LIMIT_UNIT_BY_LIMIT = {
  duration: 'millisecond',
  'token-count': 'token',
  cost: 'microdollar',
  'agent-session-count': 'count'
} as const satisfies TPipelineStepLimitUnitByLimit
