import type { TPipelineCycleLimit } from './pipeline-cycle-limits.types.js'

export const PIPELINE_CYCLE_LIMITS = [
  'duration',
  'token-count',
  'cost',
  'round-count'
] as const satisfies readonly TPipelineCycleLimit[]
