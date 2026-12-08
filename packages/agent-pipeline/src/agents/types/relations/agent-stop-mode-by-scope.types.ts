import type { TAgentScope } from '../../../../../agent-pipeline-builder/src/agent-scope/agent-scope.types.js'

import type { AGENT_STOP_MODES_BY_SCOPE } from './agent-stop-mode-by-scope.js'

export type TAgentStopModeByScope = {
  readonly [GScope in TAgentScope]: (typeof AGENT_STOP_MODES_BY_SCOPE)[GScope][number]
}
