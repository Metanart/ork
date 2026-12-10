import type {
  TCommonLimit,
  TLimitSettings,
  TLimitUnit
} from '../../../../shared/limits/limits.types.js'
import type { TAgentSessionStepStopEffect } from '../stops/agent-step-stop-effects.types.js'

export type TAgentSessionStepLimit =
  | TCommonLimit
  /** Tool calls that the model makes in the answer of the step. */
  | 'tool-call-count'
  /** Input tokens that the model call of the step receives: the size of its context. */
  | 'input-token-count'
  /** Output tokens of the model call of the step, thinking and tool inputs included. */
  | 'output-token-count'

export type TAgentSessionStepLimitInstructions = Readonly<
  Record<TAgentSessionStepLimit, string | null>
>

export type TAgentSessionStepLimitWithWarning = Extract<TAgentSessionStepLimit, 'input-token-count'>

export type TAgentSessionStepLimitWarningInstructions = Readonly<
  Record<TAgentSessionStepLimitWithWarning, string | null>
>

export type TAgentSessionStepLimitWarningThresholds = Readonly<
  Record<TAgentSessionStepLimitWithWarning, number | null>
>

export type TAgentSessionStepLimitUnitByLimit = Readonly<Record<TAgentSessionStepLimit, TLimitUnit>>

export type TAgentSessionStepLimitMaximums = Readonly<Record<TAgentSessionStepLimit, number | null>>

export type TAgentSessionStepLimitStopEffects = Readonly<
  Record<TAgentSessionStepLimit, TAgentSessionStepStopEffect>
>

export type TAgentSessionStepLimitSettings = TLimitSettings<
  TAgentSessionStepLimit,
  TAgentSessionStepStopEffect
>
