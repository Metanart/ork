import type { TAgentStopMode } from '../../../../../agent-pipeline-builder/src/agent-stop/agent-stop.types.js'

import type { AGENT_STOP_HANDLERS_BY_MODE } from './agent-stop-handler-by-mode.js'

export type TAgentStopHandlerByMode = {
  readonly [GMode in TAgentStopMode]: (typeof AGENT_STOP_HANDLERS_BY_MODE)[GMode][number]
}

export type TAgentAfterStopHandler = TAgentStopHandlerByMode[TAgentStopMode]
