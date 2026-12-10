import type {
  TCommonLimit,
  TLimitSettings,
  TLimitUnit
} from '../../../../shared/limits/limits.types.js'
import type { TAgentToolCallStopEffect } from '../stops/agent-tool-call-stop-effects.types.js'

export type TAgentToolCallLimit =
  | TCommonLimit
  /** Tokens of the result that the tool returns to the model. */
  | 'tool-result-token-count'

export type TAgentToolCallLimitInstructions = Readonly<Record<TAgentToolCallLimit, string | null>>

export type TAgentToolCallLimitUnitByLimit = Readonly<Record<TAgentToolCallLimit, TLimitUnit>>

export type TAgentToolCallLimitMaximums = Readonly<Record<TAgentToolCallLimit, number | null>>

export type TAgentToolCallLimitStopEffects = Readonly<
  Record<TAgentToolCallLimit, TAgentToolCallStopEffect>
>

export type TAgentToolCallLimitSettings = TLimitSettings<
  TAgentToolCallLimit,
  TAgentToolCallStopEffect
>
