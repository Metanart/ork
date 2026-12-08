import type { TAgentScope } from '../../agent-scope/types/agent-scope.types.js'

import type { AGENT_HANDLERS_BY_SCOPE } from './agent-handler-by-scope.js'

export type TAgentHandlerByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_HANDLERS_BY_SCOPE)[GScope][number]
}
