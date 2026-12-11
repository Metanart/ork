import type { TPipelineRoundLimit } from './pipeline-round-limits.types.js'

export const PIPELINE_ROUND_LIMITS = [
  'duration',
  'token-count',
  'cost'
] as const satisfies readonly TPipelineRoundLimit[]
