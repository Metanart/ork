import type { TPipelineCycleLimitStopEffects } from './pipeline-cycle-limits.types.js'

export const DEFAULT_PIPELINE_CYCLE_LIMIT_STOP_EFFECTS = {
  duration: 'end-after-agent-step',
  'token-count': 'end-after-agent-step',
  cost: 'end-after-agent-step',
  'round-count': 'end-after-round'
} as const satisfies TPipelineCycleLimitStopEffects
