import type { TCommonStopEffect } from '../../../../shared/stops/stop-effects.types.js'

export type TAgentToolCallStopEffect =
  | TCommonStopEffect
  /** Ends the result of the tool where it reaches the stop and keeps what came before. */
  | 'truncate-tool-result'

export type TAgentToolCallStopEffectInstructions = Readonly<
  Record<TAgentToolCallStopEffect, string>
>
