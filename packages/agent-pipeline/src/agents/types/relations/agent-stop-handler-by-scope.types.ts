import type { TAgentScope } from '../base/agent-scope.types.js'

import type { AGENT_STOP_HANDLERS_BY_SCOPE } from './agent-stop-handler-by-scope.js'

export type TAgentStopHandlerByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_STOP_HANDLERS_BY_SCOPE)[GScope][number]
}
