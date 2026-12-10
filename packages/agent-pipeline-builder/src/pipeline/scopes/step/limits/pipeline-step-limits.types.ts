import type { TCommonLimit } from '../../../../shared/limits/limits.types.js'

export type TPipelineStepLimit =
  | TCommonLimit
  /** Agent sessions of the step: the first one, its retries and the sessions that continue from a handover. */
  | 'agent-session-count'

export type TPipelineStepLimitInstructions = Readonly<Record<TPipelineStepLimit, string>>
