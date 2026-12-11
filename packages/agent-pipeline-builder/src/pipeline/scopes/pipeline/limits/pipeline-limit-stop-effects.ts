import type { TPipelineLimitStopEffects } from './pipeline-limits.types.js'

export const DEFAULT_PIPELINE_LIMIT_STOP_EFFECTS = {
  duration: 'end-after-agent-step',
  'token-count': 'end-after-agent-step',
  cost: 'end-after-agent-step',
  'pipeline-step-count': 'end-after-pipeline-step',
  'agent-session-count': 'end-after-agent-session'
} as const satisfies TPipelineLimitStopEffects
