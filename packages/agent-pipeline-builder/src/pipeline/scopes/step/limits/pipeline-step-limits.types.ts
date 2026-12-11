import type {
  TCommonLimit,
  TLimitSettings,
  TLimitUnit
} from '../../../../shared/limits/limits.types.js'
import type { TPipelineStepStopEffect } from '../stops/pipeline-step-stop-effects.types.js'

export type TPipelineStepLimit =
  | TCommonLimit
  /** Agent sessions of the step: the first one, its retries and the sessions that continue from a handover. */
  | 'agent-session-count'

export type TPipelineStepLimitInstructions = Readonly<Record<TPipelineStepLimit, string | null>>

export type TPipelineStepLimitUnitByLimit = Readonly<Record<TPipelineStepLimit, TLimitUnit>>

export type TPipelineStepLimitMaximums = Readonly<Record<TPipelineStepLimit, number | null>>

export type TPipelineStepLimitStopEffects = Readonly<
  Record<TPipelineStepLimit, TPipelineStepStopEffect>
>

export type TPipelineStepLimitSettings = TLimitSettings<TPipelineStepLimit, TPipelineStepStopEffect>
