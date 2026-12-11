import type {
  TCommonLimit,
  TLimitSettings,
  TLimitUnit
} from '../../../../shared/limits/limits.types.js'
import type { TPipelineRoundStopEffect } from '../stops/pipeline-round-stop-effects.types.js'

export type TPipelineRoundLimit = TCommonLimit

export type TPipelineRoundLimitInstructions = Readonly<Record<TPipelineRoundLimit, string | null>>

export type TPipelineRoundLimitUnitByLimit = Readonly<Record<TPipelineRoundLimit, TLimitUnit>>

export type TPipelineRoundLimitMaximums = Readonly<Record<TPipelineRoundLimit, number | null>>

export type TPipelineRoundLimitStopEffects = Readonly<
  Record<TPipelineRoundLimit, TPipelineRoundStopEffect>
>

export type TPipelineRoundLimitSettings = TLimitSettings<
  TPipelineRoundLimit,
  TPipelineRoundStopEffect
>
