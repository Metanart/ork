import type { TCommonStopEffect } from '../../../../shared/stops/stop-effects.types.js'

export type TAgentSessionStepStopEffect =
  | TCommonStopEffect
  /** Lets the running tool calls of the step finish and starts no next one. */
  | 'end-after-tool-call'
  /** Does not start the next tool call of the step and lets the tool calls after it go on. */
  | 'skip-tool-call'
  /** Ends the answer of the model where it reaches the stop and keeps what came before. A tool call that was cut before it was complete is not carried out. */
  | 'truncate-answer'

export type TAgentSessionStepStopEffectInstructions = Readonly<
  Record<TAgentSessionStepStopEffect, string>
>
