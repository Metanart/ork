import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'

import type { AGENT_STOP_HANDLERS_BY_SCOPE } from './agent-stop-handler-by-scope.js'

export type TAgentStopHandlerByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_STOP_HANDLERS_BY_SCOPE)[GScope][number]
}
