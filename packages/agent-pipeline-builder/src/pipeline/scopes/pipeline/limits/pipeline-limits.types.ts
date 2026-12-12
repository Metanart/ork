import type {
  TCommonLimit,
  TLimitSettings,
  TLimitUnit
} from '../../../../shared/limits/limits.types.js'
import type { TPipelineStopEffect } from '../stops/pipeline-stop-effects.types.js'

export type TPipelineLimit =
  | TCommonLimit
  /** Runs of the steps of the pipeline, every repeat of a step in a cycle counted. */
  | 'pipeline-step-count'
  /** Agent sessions of the pipeline, in all its steps together. */
  | 'agent-session-count'

export type TPipelineLimitInstructions = Readonly<Record<TPipelineLimit, string | null>>

export type TPipelineLimitUnitByLimit = Readonly<Record<TPipelineLimit, TLimitUnit>>

export type TPipelineLimitMaximums = Readonly<Record<TPipelineLimit, number | null>>

export type TPipelineLimitStopEffects = Readonly<Record<TPipelineLimit, TPipelineStopEffect>>

export type TPipelineLimitSettings = TLimitSettings<TPipelineLimit, TPipelineStopEffect>
