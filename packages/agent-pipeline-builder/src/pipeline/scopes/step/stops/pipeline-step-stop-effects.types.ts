import type { TAgentSessionStopEffect } from '../../../../agent/scopes/session/stops/agent-session-stop-effects.types.js'

export type TPipelineStepStopEffect =
  | TAgentSessionStopEffect
  /** Lets the running agent session of the step finish and starts no next one. */
  | 'end-after-agent-session'
