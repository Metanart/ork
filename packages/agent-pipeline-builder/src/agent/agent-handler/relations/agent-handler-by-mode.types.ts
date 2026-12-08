import type { TAgentStopMode } from '../../agent-stop/types/agent-stop.types.js'

import type { AGENT_HANDLERS_BY_MODE } from './agent-handler-by-mode.js'

export type TAgentHandlerByMode = {
  readonly [GMode in TAgentStopMode]: (typeof AGENT_HANDLERS_BY_MODE)[GMode][number]
}

export type TAgentAfterStopHandler = TAgentHandlerByMode[TAgentStopMode]
