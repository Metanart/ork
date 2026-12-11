import type { TCommonStopEffect } from '../../../../shared/stops/stop-effects.types.js'

export type TAgentSessionStopEffect =
  | TCommonStopEffect
  /** Lets the running step of the session finish and starts no next one. */
  | 'end-after-agent-step'

export type TAgentSessionStopEffectInstructions = Readonly<
  Record<TAgentSessionStopEffect, string | null>
>
