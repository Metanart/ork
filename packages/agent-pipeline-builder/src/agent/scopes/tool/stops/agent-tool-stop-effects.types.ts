import type { TCommonStopEffect } from '../../../../shared/stops/stops.types.js'

export type TAgentToolStopEffect =
  | TCommonStopEffect
  /** Ends the result of the tool where it reaches the stop and keeps what came before. */
  | 'truncate-tool-result'

export type TAgentToolStopEffectInstructions = Readonly<Record<TAgentToolStopEffect, string>>
