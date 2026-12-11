import type { TPipelineRoundLimitStopEffects } from './pipeline-round-limits.types.js'

export const DEFAULT_PIPELINE_ROUND_LIMIT_STOP_EFFECTS = {
  duration: 'end-after-agent-step',
  'token-count': 'end-after-agent-step',
  cost: 'end-after-agent-step'
} as const satisfies TPipelineRoundLimitStopEffects
