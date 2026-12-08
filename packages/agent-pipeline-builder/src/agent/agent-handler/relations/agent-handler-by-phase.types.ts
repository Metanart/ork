import type { TAgentScopePhase } from '../../agent-scope/types/agent-scope.types.js'

import type { AGENT_HANDLERS_BY_PHASE } from './agent-handler-by-phase.js'

export type TAgentHandlerByPhase = {
  readonly [GPhase in TAgentScopePhase]: (typeof AGENT_HANDLERS_BY_PHASE)[GPhase][number]
}
