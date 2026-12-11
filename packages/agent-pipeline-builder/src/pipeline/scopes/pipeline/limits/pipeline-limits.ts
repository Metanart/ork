import type { TPipelineLimit } from './pipeline-limits.types.js'

export const PIPELINE_LIMITS = [
  'duration',
  'token-count',
  'cost',
  'pipeline-step-count',
  'agent-session-count'
] as const satisfies readonly TPipelineLimit[]
