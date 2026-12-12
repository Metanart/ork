import type {
  TCommonLimit,
  TLimitSettings,
  TLimitUnit
} from '../../../../shared/limits/limits.types.js'
import type { TPipelineCycleStopEffect } from '../stops/pipeline-cycle-stop-effects.types.js'

export type TPipelineCycleLimit =
  | TCommonLimit
  /** Rounds of the cycle, the first one included. */
  | 'round-count'

export type TPipelineCycleLimitInstructions = Readonly<Record<TPipelineCycleLimit, string | null>>

export type TPipelineCycleLimitUnitByLimit = Readonly<Record<TPipelineCycleLimit, TLimitUnit>>

export type TPipelineCycleLimitMaximums = Readonly<Record<TPipelineCycleLimit, number | null>>

export type TPipelineCycleLimitStopEffects = Readonly<
  Record<TPipelineCycleLimit, TPipelineCycleStopEffect>
>

export type TPipelineCycleLimitSettings = TLimitSettings<
  TPipelineCycleLimit,
  TPipelineCycleStopEffect
>
