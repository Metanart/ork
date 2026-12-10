import type {
  TAgentSessionStepLimitWarningInstructions,
  TAgentSessionStepLimitWarningThresholds
} from '../../step/limits/agent-step-limits.types.js'
import type { TAgentSessionLimit } from '../limits/agent-session-limits.types.js'

/** A notice reaches the agent as a message that is added to its conversation before its next step. */
export type TAgentSessionNotice =
  /** Tells the agent ahead that it will be stopped, so that it finishes what it is doing and reports. */
  | 'warn-before-stop'
  /** Reminds the agent to update its handover, so that a stop of any kind loses at most one interval of work. */
  | 'update-checkpoint'
  /** Lets the stopped agent write its report and handover from a reserved budget. */
  | 'write-handover'

export type TAgentSessionNoticeTrigger =
  /**
   * A limit of the session or of a scope above it reaches its warning threshold before the stop.
   * The notice is sent once for a limit, when its count first reaches the threshold.
   * For a count that starts again, such as the identical steps in a row, it is sent every time the count reaches the threshold again.
   */
  | 'threshold'
  /** A limit of the session or of a scope above it grows by a set amount, whether a stop comes or not. */
  | 'interval'
  /** The session is stopped. */
  | 'stop'

export type TAgentSessionNoticeTriggerByNotice = Readonly<
  Record<TAgentSessionNotice, TAgentSessionNoticeTrigger>
>

export type TAgentSessionWarnBeforeStopNoticeDefinition = {
  thresholdRatio?: number
}

export type TAgentSessionWarnBeforeStopNoticeSetting = {
  trigger: TAgentSessionNoticeTrigger
  thresholdBySessionLimit: Readonly<Record<TAgentSessionLimit, number | null>>
  thresholdByStepLimit: TAgentSessionStepLimitWarningThresholds
  instructionsBySessionLimit: Readonly<Record<TAgentSessionLimit, string | null>>
  instructionsByStepLimit: TAgentSessionStepLimitWarningInstructions
}

export type TAgentSessionUpdateCheckpointNoticeDefinition = {
  intervalByLimit: Partial<Record<TAgentSessionLimit, number>>
}

export type TAgentSessionUpdateCheckpointNoticeSetting = {
  trigger: TAgentSessionNoticeTrigger
  intervalByLimit: Readonly<Record<TAgentSessionLimit, number | null>>
  instructions: string | null
}

export type TAgentSessionWriteHandoverNoticeDefinition = {
  reservedAgentStepCount?: number
}

export type TAgentSessionWriteHandoverNoticeSetting = {
  trigger: TAgentSessionNoticeTrigger
  /**
   * Steps that the stopped agent may still make after the stop, whichever limit of the session stopped it.
   * They come over the limit of the steps: with a limit of 100 steps and 3 reserved steps the session makes at most 103.
   */
  reservedAgentStepCount: number
  instructions: string | null
}

export type TAgentSessionNoticeWithOwnInstructions = Exclude<
  TAgentSessionNotice,
  'warn-before-stop'
>

export type TAgentSessionNoticeInstructions = Readonly<
  Record<TAgentSessionNoticeWithOwnInstructions, string | null>
>

export type TAgentSessionNoticeDefinitions = {
  'warn-before-stop'?: TAgentSessionWarnBeforeStopNoticeDefinition | null
  'update-checkpoint'?: TAgentSessionUpdateCheckpointNoticeDefinition | null
  'write-handover'?: TAgentSessionWriteHandoverNoticeDefinition | null
}

export type TAgentSessionNoticeSettings = {
  'warn-before-stop': TAgentSessionWarnBeforeStopNoticeSetting | null
  'update-checkpoint': TAgentSessionUpdateCheckpointNoticeSetting | null
  'write-handover': TAgentSessionWriteHandoverNoticeSetting | null
}
