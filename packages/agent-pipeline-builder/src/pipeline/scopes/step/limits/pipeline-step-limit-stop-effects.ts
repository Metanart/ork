import type { TPipelineStepLimitStopEffects } from './pipeline-step-limits.types.js'

export const DEFAULT_PIPELINE_STEP_LIMIT_STOP_EFFECTS = {
  duration: 'end-after-agent-step',
  'token-count': 'end-after-agent-step',
  cost: 'end-after-agent-step',
  'agent-session-count': 'end-after-agent-session'
} as const satisfies TPipelineStepLimitStopEffects
