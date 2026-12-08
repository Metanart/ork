import type { TAgentScopePhase } from '../base/agent-scope.types.js'

import type { AGENT_STOP_HANDLERS_BY_PHASE } from './agent-stop-handler-by-phase.js'

export type TAgentStopHandlerByPhase = {
  readonly [GPhase in TAgentScopePhase]: (typeof AGENT_STOP_HANDLERS_BY_PHASE)[GPhase][number]
}
