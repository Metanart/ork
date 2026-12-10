import type {
  TCommonLimit,
  TLimitSetting,
  TLimitUnit
} from '../../../../shared/limits/limits.types.js'
import type { TAgentSessionStopEffect } from '../stops/agent-session-stop-effects.types.js'

export type TAgentSessionLimit =
  | TCommonLimit
  /** Steps of the session. */
  | 'agent-step-count'
  /** Tool calls of the session, in all its steps together. */
  | 'tool-call-count'
  /** Identical steps of the session in a row, a sign that the work makes no progress. */
  | 'repeated-agent-step-count'
  /** Levels of subagents below the session: a tool call of the session starts a session, and so on down. */
  | 'subagent-depth'

export type TAgentSessionLimitInstructions = Readonly<Record<TAgentSessionLimit, string | null>>

export type TAgentSessionLimitUnitByLimit = Readonly<Record<TAgentSessionLimit, TLimitUnit>>

export type TAgentSessionLimitMaximums = Readonly<Record<TAgentSessionLimit, number | null>>

export type TAgentSessionLimitStopEffects = Readonly<
  Record<TAgentSessionLimit, TAgentSessionStopEffect>
>

export type TAgentSessionLimitSetting = TLimitSetting<TAgentSessionStopEffect>

export type TAgentSessionLimitSettings = Readonly<
  Record<TAgentSessionLimit, TAgentSessionLimitSetting | null>
>
